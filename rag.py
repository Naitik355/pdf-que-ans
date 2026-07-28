from langchain_google_genai import ChatGoogleGenerativeAI,GoogleGenerativeAIEmbeddings
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.prompts import PromptTemplate
from langchain_chroma import Chroma
from langchain_core.runnables import RunnableParallel,RunnablePassthrough,RunnableLambda
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
import os
load_dotenv()

model=ChatGoogleGenerativeAI(model="gemini-3.1-flash-lite",api_key=os.getenv('GOOGLE_API_KEY'))
embeddings=GoogleGenerativeAIEmbeddings(model='gemini-embedding-2-preview')
store=Chroma(
    collection_name="pdf_q-a",
    embedding_function=embeddings,
    persist_directory='./Project-2/pdfs'
)
parser=StrOutputParser()

def format(docs):
    return '\n\n'.join(doc.page_content for doc in docs)

retriver=store.as_retriever(search_type='mmr',search_kwargs={'k':5,'fetch_k':20})

parallel_chain=RunnableParallel({
    'context':retriver|RunnableLambda(format),
    'question':RunnablePassthrough()
})

prompts=PromptTemplate(
        template="""You are a helpful AI assistant.

        Answer the user's question ONLY using the provided PDF context.
        If the answer cannot be found in the PDF, reply with:
        "I don't know based on the provided document."

        Context:
        {context}

        Question:
        {question}""",
        input_variables=['context','question']  
)

chain=parallel_chain|prompts|model|parser
