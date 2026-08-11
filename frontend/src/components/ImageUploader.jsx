import { useRef, useState } from "react";

function ImageUploader({
  file,
  onFileChange,
  onClear,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files) {
    const selectedFile = files?.[0];

    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      return;
    }

    onFileChange(selectedFile);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);

    handleFiles(event.dataTransfer.files);
  }

  function handleInputChange(event) {
    handleFiles(event.target.files);
  }

  function openFilePicker() {
    inputRef.current?.click();
  }

  return (
    <div
      className={`upload-box ${dragging ? "upload-box--dragging" : ""} ${!file ? "upload-box--empty" : ""}`}
      onClick={() => {
        if (!file) {
          openFilePicker();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        className="file-input-hidden"
        type="file"
        accept="image/*"
        onChange={handleInputChange}
      />

      {!file ? (
        <>
          <div className="upload-icon">↑</div>

          <h2>Drop an image here</h2>

          <p>
            Drag and drop an image, or browse your files.
          </p>

          <button
            type="button"
            className="browse-button"
            onClick={(e) => {
              e.stopPropagation();
              openFilePicker();
            }}
          >
            Browse files
          </button>
        </>
      ) : (
        <>
          <div className="upload-success">✓</div>

          <h2>{file.name}</h2>

          <p>
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </p>

          <div className="upload-actions">
            <button
              type="button"
              className="browse-button"
              onClick={openFilePicker}
            >
              Replace image
            </button>

            <button
              type="button"
              className="clear-button"
              onClick={onClear}
            >
              Clear
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default ImageUploader;