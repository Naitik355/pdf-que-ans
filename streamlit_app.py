import os
import streamlit as st
from ingest import ingest
from rag import chain

# Page configuration
st.set_page_config(
    page_title="PDF RAG Assistant",
    page_icon="📚",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom Styling
st.markdown("""
    <style>
    .main-header {
        font-size: 2.2rem;
        font-weight: 700;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        margin-bottom: 0.5rem;
    }
    .sub-header {
        font-size: 1rem;
        color: #6c757d;
        margin-bottom: 1.5rem;
    }
    .stChatMessage {
        border-radius: 12px;
        padding: 8px 12px;
        margin-bottom: 8px;
    }
    .upload-card {
        background-color: #f8f9fa;
        border-radius: 10px;
        padding: 15px;
        border: 1px dashed #cbd5e1;
    }
    </style>
""", unsafe_allow_html=True)

# Ensure uploads directory exists
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Initialize Session State
if "messages" not in st.session_state:
    st.session_state.messages = [
        {
            "role": "assistant",
            "content": "👋 Hello! Upload a PDF document using the sidebar, then ask me any question about its content."
        }
    ]

if "uploaded_files" not in st.session_state:
    st.session_state.uploaded_files = []

# Sidebar - Document Ingestion
with st.sidebar:
    st.title("📄 Document Hub")
    st.markdown("Upload your PDF files here to index them for Q&A.")
    
    uploaded_file = st.file_uploader(
        "Choose a PDF file",
        type=["pdf"],
        help="Select a PDF file to process and query"
    )

    if uploaded_file is not None:
        if uploaded_file.name not in st.session_state.uploaded_files:
            file_path = os.path.join(UPLOAD_FOLDER, uploaded_file.name)
            
            with st.spinner(f"Ingesting '{uploaded_file.name}'..."):
                try:
                    # Save uploaded file
                    with open(file_path, "wb") as f:
                        f.write(uploaded_file.getbuffer())
                    
                    # Run RAG Ingestion pipeline
                    ingest(file_path)
                    
                    st.session_state.uploaded_files.append(uploaded_file.name)
                    st.success(f"Successfully processed `{uploaded_file.name}`!")
                except Exception as e:
                    st.error(f"Failed to ingest document: {str(e)}")
        else:
            st.info(f"ℹ️ `{uploaded_file.name}` is already indexed.")

    st.markdown("---")
    
    # Show List of Uploaded Documents
    if st.session_state.uploaded_files:
        st.subheader("📚 Indexed Documents")
        for doc in st.session_state.uploaded_files:
            st.markdown(f"- 📄 `{doc}`")
    
    st.markdown("---")
    
    # Reset Chat History Button
    if st.button("🗑️ Clear Chat History", use_container_width=True):
        st.session_state.messages = [
            {
                "role": "assistant",
                "content": "Chat history cleared. How can I help you with your document?"
            }
        ]
        st.rerun()

# Main Interface Header
st.markdown('<div class="main-header">PDF Knowledge Assistant</div>', unsafe_allow_html=True)
st.markdown('<div class="sub-header">Ask questions about your uploaded documents using Gemini & LangChain RAG</div>', unsafe_allow_html=True)

# Render Chat Messages
for message in st.session_state.messages:
    with st.chat_message(message["role"]):
        st.markdown(message["content"])

# Chat Input & Assistant Response
if prompt := st.chat_input("Ask a question about your PDF..."):
    # Add user message to state and display
    st.session_state.messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    # Generate Assistant Response
    with st.chat_message("assistant"):
        with st.spinner("Searching document & generating answer..."):
            try:
                response = chain.invoke(prompt)
                st.markdown(response)
                st.session_state.messages.append({"role": "assistant", "content": response})
            except Exception as e:
                error_msg = f"⚠️ An error occurred while retrieving answer: {str(e)}"
                st.error(error_msg)
                st.session_state.messages.append({"role": "assistant", "content": error_msg})
