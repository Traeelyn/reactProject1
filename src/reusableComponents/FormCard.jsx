import React from 'react';
import { ArrowLeft } from 'lucide-react';
import 'bootstrap/dist/css/bootstrap.min.css';

const FormCard = ({
  title,
  backButtonText = "Back",
  onBack,
  onSubmit,
  onCancel,
  submitButtonText = "Submit",
  cancelButtonText = "Cancel",
  isSubmitDisabled = false,
  children,
  className = ""
}) => {
  const handleSubmit = (e) => {
    e.preventDefault(); // stop browser reload
    onSubmit();
  };

  return (
    <div className={`forms ${className}`}>
      <div className="question-form-container">
        {/* Header */}
        <div className="mb-4">
          <button 
            type="button"
            onClick={onBack}
            className="btn btn-link text-primary p-0 mb-3 d-flex align-items-center"
            style={{ textDecoration: 'none' }}
          >
            <ArrowLeft size={20} className="me-2" />
            {backButtonText}
          </button>
          <h2 className="mb-0">{title}</h2>
        </div>

        {/* Main Form Card */}
        <div className="card">
          <div className="card-body p-4">
            <form onSubmit={handleSubmit}>
              {children}

              {/* Action Buttons */}
              <div className="d-flex gap-3 mt-5">
                <button
                  type="submit"
                  className="btn btn-primary btn-lg px-4"
                  disabled={isSubmitDisabled}
                >
                  {submitButtonText}
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="btn btn-outline-secondary btn-lg px-4"
                >
                  {cancelButtonText}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FormCard;
