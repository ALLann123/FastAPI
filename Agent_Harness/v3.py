import sys
import os
import asyncio
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage, ToolMessage
from langchain_mcp_adapters.client import MultiServerMCPClient


# prevent emoji's from crashing the windows console
sys.stdout.reconfigure(encoding="utf-8")

load_dotenv()

MODEL = "openai/gpt-oss-120b"

# how many tool rounds before we bail
MAX_TOOL_ROUNDS = 8


async def build_client():
    """Connect to the FastMCP server and return an LLM bound to its tools."""
    mcp_client = MultiServerMCPClient(
        {
            "harness": {
                "command": sys.executable,      # same interpreter as this script
                "args": ["mcp_server.py"],      # the FastMCP server we wrote
                "transport": "stdio",
                "env": {"PYTHONIOENCODING": "utf-8"},  # Windows safety
            }
        }
    )

    tools = await mcp_client.get_tools()
    print(f"loaded {len(tools)} MCP tools: {[t.name for t in tools]}")

    client = ChatGroq(
        temperature=0.2,
        groq_api_key=os.getenv("GROQ_API_KEY"),
        model_name=MODEL,
    ).bind_tools(tools)

    return client, {t.name: t for t in tools}


async def _run_tool_call(call: dict, tools_by_name: dict) -> str:
    """Execute one MCP tool call and return its result as a string."""
    name = call.get("name")
    args = call.get("args", {}) or {}
    print(f"  [tool] {name}({args})")

    fn = tools_by_name.get(name)
    if fn is None:
        return f"error: unknown tool {name}"

    try:
        # MCP tools are async, so we await ainvoke
        result = await fn.ainvoke(args)
        return str(result)
    except TypeError as e:
        return f"error: bad arguments for {name}: {e}"
    except Exception as e:  # noqa: BLE001 - surface to the model
        return f"error: {type(e).__name__}: {e}"


async def chat(user_message: str, client, tools_by_name: dict) -> str:
    messages = [
        SystemMessage(
            content=(
                "You are a helpful personal assistant with access to a "
                "workspace folder and a web fetch tool. Use tools to inspect "
                "and modify files, and to read web pages when the user gives "
                "a URL. Prefer create_file for new files and write_file for "
                "edits."
            )
        ),
        HumanMessage(content=user_message),
    ]

    # agentic loop: let the model chain multiple tool calls per turn
    for _ in range(MAX_TOOL_ROUNDS):
        response = await client.ainvoke(messages)
        messages.append(response)

        # no tool requested -> final answer
        if not response.tool_calls:
            return response.content or ""

        # execute every tool call the model asked for this round
        for call in response.tool_calls:
            result = await _run_tool_call(call, tools_by_name)
            messages.append(
                ToolMessage(content=result, tool_call_id=call["id"])
            )
        # loop back so the model sees the results and can decide what's next

    return "error: too many tool rounds, aborting turn"


async def main():
    client, tools_by_name = await build_client()

    print(f"v3 assistant ({MODEL}) - ctrl+c to quit")
    try:
        while True:
            # input() is blocking; run it in a thread so async stays responsive
            question = await asyncio.to_thread(input, "\nyou: ")
            reply = await chat(question, client, tools_by_name)
            print("\nassistant:", reply)
    except (EOFError, KeyboardInterrupt):
        print("\nbye!")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nbye!")