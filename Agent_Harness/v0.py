import sys
from langchain_groq import ChatGroq
from dotenv import load_dotenv
import os
from langchain_core.messages import SystemMessage, HumanMessage

# prevent emoji's from crashing the windows console
sys.stdout.reconfigure(encoding="utf-8") 

load_dotenv()

MODEL="openai/gpt-oss-120b"

client = ChatGroq(
    temperature=0.2,
    groq_api_key=os.getenv("GROQ_API_KEY"),
    model_name=MODEL,
)

# Communicate with brain
def chat(user_message: str)-> str:
    response=client.invoke([
        SystemMessage(content="You are a helpful personal assistant."),
        HumanMessage(content=user_message)
    ])
    return response.content or ""

if __name__=="__main__":
    print(f"v0 assistant ({MODEL}) - ctrl+x to quit")
    try:
        while True:
            question=input("\nyou:")
            print("\nassistant: ", chat(question))
    except (EOFError, KeyboardInterrupt):
        print("\nbye!")