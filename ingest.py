from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from dotenv import load_dotenv
load_dotenv()

embeddings=GoogleGenerativeAIEmbeddings(model='gemini-embedding-2-preview')
store=Chroma(
    collection_name="pdf_q-a",
    embedding_function=embeddings,
    persist_directory='./Project-2/pdfs'
)
splitter=RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=10
)

def ingest(pdf_path):
    loader=PyPDFLoader(pdf_path)
    docs=loader.load()
    chunks=splitter.split_documents(docs)
    store.add_documents(chunks)

