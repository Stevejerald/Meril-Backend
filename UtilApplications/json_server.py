from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import json
import os

app = Flask(__name__)
CORS(app)

# Dynamic route to serve any JSON file
@app.route("/<filename>")
def serve_json_file(filename):
    try:
        # Ensure filename ends with .json for security
        if not filename.endswith('.json'):
            return jsonify({"error": "Only JSON files are allowed"}), 400
        
        # Look in MITE-SCRAPPER-SYSTEM/OUTPUT
        base_dir = r"D:\Tender System\ERP\UtilApplications\MITE-SCRAPPER-SYSTEM\OUTPUT"
        file_path = os.path.join(base_dir, filename)

        # Check if file exists
        if not os.path.exists(file_path):
             # Fallback to current directory for backward compatibility
             if os.path.exists(filename):
                 file_path = filename
             else:
                 return jsonify({"error": f"File {filename} not found in {base_dir} or root"}), 404
        
        # Serve the JSON file
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return jsonify(data)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Keep the original /data endpoint for backward compatibility
@app.route("/data")
def serve_index_json():
    try:
        with open("index.json", "r", encoding="utf-8") as f:
            data = json.load(f)
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5006, debug=True)