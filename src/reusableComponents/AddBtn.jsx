import React from "react";
import "../css/AddBtn.css"; 

function AddButton({ label = "Add", onClick }) {
  return (
    <button type="button" className="add-btn" onClick={onClick}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
      {label}
    </button>
  );
}

export default AddButton;
