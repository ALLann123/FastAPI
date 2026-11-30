import sys
from dotenv import load_dotenv
import os
import json
from pathlib import Path
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage, ToolMessage
from langchain_core.tools import tool


# prevent emoji's from crashing the windows console
sys.stdout.reconfigure(encoding="utf-8") 

load_dotenv()

MODEL="openai/gpt-oss-120b"
WORKSPACE = Path(__file__).parent / "workspace"


# --- helpers ----------------------------------------------------------------
def _safe_path(filename: str) -> Path:
    """Resolve filename inside WORKSPACE, refusing traversal outside it."""
    path = (WORKSPACE / filename).resolve()
    if WORKSPACE.resolve() not in path.parents and path != WORKSPACE.resolve():
        raise ValueError(f"refusing path outside workspace: {filename}")
    return path


# Tools: Plain python functions
@tool 
def list_files()-> str:
    """List the files in the assistant's workspace folder"""
    return "\n".join(p.name for p in WORKSPACE.iterdir()) or "(empty)"

@tool
def read_file(filename:str)-> str:
    """Read a file from the workspace folder"""
    path = WORKSPACE / filename
    if not path.is_file():
        return f"error: no file named {filename}"
    return path.read_text(encoding="utf-8")

@tool
def create_file(filename: str, content: str = "") -> str:
    """Create a new file (fails if it already exists)."""
    try:
        path = _safe_path(filename)
    except ValueError as e:
        return f"error: {e}"
    if path.exists():
        return f"error: {filename} already exists - use write_file to overwrite"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return f"created {filename} ({len(content)} chars)"

@tool
def write_file(filename: str, content: str) -> str:
    """Overwrite (or create) a file with the given content."""
    try:
        path = _safe_path(filename)
    except ValueError as e:
        return f"error: {e}"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return f"wrote {filename} ({len(content)} chars)"

@tool
def delete_file(filename: str) -> str:
    """Delete a file from the workspace folder."""
    try:
        path = _safe_path(filename)
    except ValueError as e:
        return f"error: {e}"
    if not path.is_file():
        return f"error: no file named {filename}"
    # ask the human before destructive actions
    confirm = input(f"  [confirm] delete {filename}? [y/N] ").strip().lower()
    if confirm != "y":
        return f"error: deletion of {filename} declined by user"
    path.unlink()
    return f"deleted {filename}"

TOOLS=[list_files, read_file, create_file, write_file, delete_file]
TOOLS_BY_NAME={t.name: t for t in TOOLS}

client = ChatGroq(
    temperature=0.2,
    groq_api_key=os.getenv("GROQ_API_KEY"),
    model_name=MODEL,
).bind_tools(TOOLS)


def chat(user_message: str)-> str:
    messages=[
        SystemMessage(content="You are a helpful personal assistant"),
        HumanMessage(content=user_message)
    ]

    response=client.invoke(messages)

    # The model didnt want a tool- just answer
    if not response.tool_calls:
        return response.content or ""

    # Run the tools it asked for and give it the results...ONCE
    messages.append(response)
    for call in response.tool_calls:
        args=call.get("args",{})
        print(f"[tool]{call['name']}({args})")
        result=TOOLS_BY_NAME[call['name']].invoke(args)
        messages.append(
            ToolMessage(content=str(result), tool_call_id=call['id'])
        )

    final=client.invoke(messages)
    return final.content or ""

if __name__ == "__main__":
    print(f"v1 assistant ({MODEL}) - ctrl+c to quit")
    try:
        while True:
            question = input("\nyou: ")
            print("\nassistant:", chat(question))
    except (EOFError, KeyboardInterrupt):
        print("\nbye!")

"""
Agent_Harness>python v1.py
v1 assistant (openai/gpt-oss-120b) - ctrl+c to quit

you: create quotes.txt file in workspace
[tool]create_file({'content': '', 'filename': 'quotes.txt'})

assistant: The file **quotes.txt** has been created in the workspace. Let me know if you’d like to add any content or need anything else!

you: Add content to the text file. 2 quotes from mr.robot
[tool]list_files({})

assistant:

you: Add content to the text file quotes.txt. 2 quotes from mr.robot
[tool]list_files({})

assistant:

you: Create a text file with three quotes from mr.robot in the workspace directory
[tool]create_file({'content': '1. "I\'m not a hero. I\'m a hacker."\n2. "Control is an illusion."\n3. "You can’t change the world if you’re not willing to break it."', 'filename': 'mr_robot_quotes.txt'})

assistant: The file **mr_robot_quotes.txt** has been created in the workspace with three quotes from *Mr. Robot*. Let me know if you’d like to view its contents or make any changes!

you:

assistant: Hello! How can I assist you today?

you: list the files in workspace
[tool]list_files({})

assistant: Here are the files currently in the workspace:

- `mr_robot_quotes.txt`
- `quotes.txt`

you: delete quotes.txt
[tool]delete_file({'filename': 'quotes.txt'})
  [confirm] delete quotes.txt? [y/N] y

assistant: The file **quotes.txt** has been deleted. Let me know if there’s anything else you’d like to do!

you:
bye!
"""