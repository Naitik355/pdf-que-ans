from flask import Flask,jsonify,render_template,request
from flask_cors import CORS

from rag import chain
from ingest import ingest
import os

app=Flask(__name__)
CORS(app)
UPLOAD_FOLDER="uploads"
os.makedirs(UPLOAD_FOLDER,exist_ok=True)
app.config["UPLOAD_FOLDER"]=UPLOAD_FOLDER

@app.route('/')
def home():
    return render_template('index.html')


@app.route('/upload',methods=['POST'])
def upload():
    if "pdf" not in request.files:
        return jsonify({"error":"File not found"}),400
    file=request.files['pdf']
    if file.filename=="":
        return jsonify({"error":"No file selected"}),400
    
    path=os.path.join(app.config["UPLOAD_FOLDER"],file.filename)
    file.save(path)
    ingest(path)
    return jsonify({"Message":"Pdf uploaded successfully"})

@app.route('/ask',methods=['POST'])
def ask():
    data=request.get_json()
    question=data.get('question')
    if not question:
        return jsonify({"error":"No question found"}),400
    
    answer=chain.invoke(question)   
    return jsonify({"answer":answer})



if __name__=='__main__':
    app.run(debug=True)