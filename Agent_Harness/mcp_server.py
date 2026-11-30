import sys
from fastmcp import FastMCP

# Prevent emoji from crashing Windows console
sys.stdout.reconfigure(encoding="utf-8")

# Create the main MCP server
mcp = FastMCP("AgentHarness-Fetch-Server")


# Key: Mount the official mcp-server-fetch as a sub-server
# Method 1: Use uvx (recommended, no pre-installation required)
# Mount the fetch tool by starting a subprocess
mcp.mount(
    "fetch",
    "uvx",
    args=["--with", "mcp<2", "mcp-server-fetch"],
)


# Optional: Add a simple local tool to verify the server is working
@mcp.tool
def ping() -> str:
    """Test whether the MCP server is alive."""
    return "pong"


if __name__ == "__main__":
    # Run with stdio transport, suitable for local Agent Harness subprocess calls
    mcp.run(transport="stdio")