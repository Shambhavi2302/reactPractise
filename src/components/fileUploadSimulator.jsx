import React, { useState, useEffect } from "react";

const FileUploadSimulator = () => {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = (e) => {
    setFile(e.target.files[0]);
    setProgress(0);
  };

  const simulateUpload = () => {
    if (!file) return;

    setIsUploading(true);
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          return 100;
        }
        return prev + 5; // increments upload progress
      });
    }, 200); // updates every 200ms
  };

  return (
    <div style={{ width: "300px", margin: "20px auto", fontFamily: "Arial" }}>
      <h3>Upload File</h3>

      <input type="file" onChange={handleFileSelect} />
      
      <button
        onClick={simulateUpload}
        disabled={!file || isUploading}
        style={{
          marginTop: "10px",
          padding: "8px 16px",
          cursor: file && !isUploading ? "pointer" : "not-allowed",
        }}
      >
        {isUploading ? "Uploading..." : "Upload"}
      </button>

      {/* Progress bar */}
      {isUploading || progress > 0 ? (
        <div style={{ marginTop: "15px" }}>
          <div
            style={{
              height: "20px",
              width: "100%",
              backgroundColor: "#eee",
              borderRadius: "10px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                backgroundColor: "#4caf50",
                transition: "width 0.2s ease-in-out",
              }}
            ></div>
          </div>
          <p style={{ textAlign: "center", marginTop: "5px" }}>
            {progress}%
          </p>
        </div>
      ) : null}
    </div>
  );
};

export default FileUploadSimulator;