import React, { useState, useEffect } from "react";
import FormCard from "../reusableComponents/FormCard";
import { useNavigate, useLocation } from "react-router-dom";
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import "../css/AddApplicant.css";

// API configuration
const API_BASE_URL = 'https://comp2140a2.uqcloud.net/api';
const JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw'; 
const USERNAME = 's4932506'; 

const AddApplicants = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const editingApplicant = location.state?.applicantToEdit || null;

  // Const for correct email format
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // ---------------- State ----------------
  const [applicant, setApplicant] = useState({
    id: editingApplicant?.id || null,
    title: editingApplicant?.title || "",
    first_name: editingApplicant?.firstname || "",
    last_name: editingApplicant?.surname || "",
    phone_number: editingApplicant?.phone_number || "",
    email_address: editingApplicant?.email_address || "",
    username: USERNAME
  });

  // Initialize interviews to load it in the form 
  const [interviews, setInterviews] = useState([]);
  const [selectedInterviewId, setSelectedInterviewId] = useState(
    editingApplicant?.interview_id || ""
  );

  // ---------------- API Helpers ----------------
  const apiRequest = async (endpoint, method = 'GET', body = null) => {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${JWT_TOKEN}`
      }
    };
    if (body) {
      options.body = JSON.stringify(body);
      if (method === 'POST' || method === 'PATCH') {
        options.headers['Prefer'] = 'return=representation';
      }
    }
    const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);
    
    // Handle empty responses (common with POST/PATCH/DELETE operations)
    const contentType = res.headers.get('content-type');
    if (method === 'DELETE' || res.status === 204 || !contentType?.includes('application/json')) {
      return null; // Return null for successful operations with no JSON response
    }
    
    // Only try to parse JSON if we expect JSON content
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  };

  // ---------------- Load Interviews ----------------
  useEffect(() => {
    const loadInterviews = async () => {
      try {
        const data = await apiRequest(`/interview?username=eq.${USERNAME}`);
        setInterviews(data);
        
        // If we have interviews but no selected interview, select the first one
        if (data.length > 0 && !selectedInterviewId && !editingApplicant) {
          setSelectedInterviewId(data[0].id);
        }
      } catch (err) {
        console.error("Failed to load interviews:", err);
      }
    };
    
    loadInterviews();
  }, []);

  // ---------------- Form Actions ----------------
  const updateApplicant = (field, value) => {
    setApplicant(prev => ({ ...prev, [field]: value }));
  };

  const handleAddApplicant = async () => {
    try {
      if (!isValidPhoneNumber(applicant.phone_number)) {
        alert("Please enter a valid phone number format.");
        return;
      }

      if(!isValidEmail(applicant.email_address)) {
        alert("Please enter a valid email format"); 
        return;
      }
      
      console.log("Saving applicant:", applicant);
      
      const payload = {
        title: applicant.title,
        firstname: applicant.first_name,
        surname: applicant.last_name,
        phone_number: applicant.phone_number,
        email_address: applicant.email_address,
        interview_id: parseInt(selectedInterviewId),
        interview_status: "Not Started",
        username: USERNAME
      };

      console.log("Payload:", payload);

      let result;
      if (applicant.id) {
        // update existing applicant
        result = await apiRequest(`/applicant?id=eq.${applicant.id}`, 'PATCH', payload);
        console.log("Updated applicant, result:", result);
      } else {
        // create new applicant
        result = await apiRequest('/applicant', 'POST', payload);
        console.log("Created applicant, result:", result);
      }
      
      console.log("Successfully saved applicant, navigating to /Applicants");
      navigate("/Applicants");
    } catch (err) {
      console.error("Failed to save applicant:", err);
      alert(`Failed to save applicant: ${err.message}`);
    }
  };

  const handleCancel = () => {
    navigate("/Applicants");
  };

  const getSelectedInterviewTitle = () => {
    const interview = interviews.find(i => i.id == selectedInterviewId); 
    return interview ? interview.title : "Select Interview";
  };

  const isSubmitDisabled = !applicant.title || 
    !applicant.first_name || 
    !applicant.last_name || 
    !applicant.phone_number ||
    !isValidPhoneNumber(applicant.phone_number) || 
    !applicant.email_address || 
    !isValidEmail(applicant.email_address) ||
    !selectedInterviewId;

  // ---------------- UI ----------------
  return (
    <FormCard
      title={editingApplicant ? 'Edit Applicant' : 'Add New Applicant'}
      backButtonText="Back to applicants"
      onBack={handleCancel}
      onSubmit={handleAddApplicant}
      onCancel={handleCancel}
      submitButtonText={editingApplicant ? 'Update Applicant' : 'Add Applicant'}
      cancelButtonText="Cancel"
      isSubmitDisabled={isSubmitDisabled}
    >
      <>
      {/* Title Field */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          Title <span className="text-danger">*</span>
        </label>
        <select
          value={applicant.title}
          onChange={(e) => updateApplicant('title', e.target.value)}
          className="form-select form-select-lg"
        >
          <option value="">Select Title...</option>
          <option value="Mr">Mr</option>
          <option value="Ms">Ms</option>
          <option value="Mrs">Mrs</option>
        </select>
      </div>

      {/* First Name Field */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          First Name <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={applicant.first_name}
          onChange={(e) => updateApplicant('first_name', e.target.value)}
          placeholder="First Name"
          className="form-control form-control-lg"
        />
      </div>

      {/* Last Name Field */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          Last Name <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={applicant.last_name}
          onChange={(e) => updateApplicant('last_name', e.target.value)}
          placeholder="Last Name"
          className="form-control form-control-lg"
        />
      </div>

      {/* Phone Number Field */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          Phone Number <span className="text-danger">*</span>
        </label>
        <PhoneInput 
          defaultCountry="AU"
          international
          withCountryCallingCode
          value={applicant.phone_number}
          onChange={(value) => updateApplicant('phone_number', value)}
          className="form-control form-control-lg"
        />
      </div>

      {/* Email Field */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          Email Address <span className="text-danger">*</span>
        </label>
        <input
          type="email"
          value={applicant.email_address}
          onChange={(e) => updateApplicant('email_address', e.target.value)}
          placeholder="Email Address"
          className="form-control form-control-lg"
        />
      </div>

      {/* Interview Selection Field */}
      <div className="mb-0">
        <label className="form-label fw-bold">
          Interview <span className="text-danger">*</span>
        </label>
        {interviews.length > 0 ? (
          <div>
            <select
              value={selectedInterviewId}
              onChange={(e) => {
                setSelectedInterviewId(e.target.value);
                updateApplicant('interview_id', e.target.value);
              }}
              className="form-select form-select-lg"
            >
              <option value="">Choose an interview...</option>
              {interviews
              .filter(interview => interview.status !== "Draft") //filter here
              .map(interview => (
                <option key={interview.id} value={interview.id}>
                  {interview.title} - {interview.job_role}
                </option>
              ))}
            </select>
            {selectedInterviewId && (
              <div className="mt-2">
                <small className="text-muted">
                  Selected: {getSelectedInterviewTitle()}
                </small>
              </div>
            )}
          </div>
        ) : (
          <div className="alert alert-warning">
            <strong>No interviews found!</strong> You need to create an interview first before adding applicants.
            <div className="mt-2">
              <button 
                onClick={() => navigate("/AddInterview")} 
                className="btn btn-sm btn-primary"
              >
                Create Interview
              </button>
            </div>
          </div>
        )}
      </div>
    </>
    </FormCard>
  );
};

export default AddApplicants;