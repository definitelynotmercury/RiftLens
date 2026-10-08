from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*", "methods":["GET","POST","PUT","DELETE","OPTIONS"]}})


