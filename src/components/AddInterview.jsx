import React, { useState } from 'react';
import FormCard from '../reusableComponents/FormCard';
import { useNavigate, useLocation } from "react-router-dom";
import "../css/AddQuestions.css";

// API configuration
const API_BASE_URL = 'https://comp2140a2.uqcloud.net/api';
const JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw'; 
const USERNAME = 's4932506'; 

const AddInterview = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const editingInterview = location.state?.interviewToEdit || null;

  const [interview, setInterview] = useState({
    id: editingInterview?.id || null,
    title: editingInterview?.title || "",
    job_role: editingInterview?.job_role || "",
    description: editingInterview?.description || "",
    status: editingInterview?.status || "Draft",
    username: USERNAME
  });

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
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  };

  const updateInterview = (field, value) => {
    setInterview(prev => ({ ...prev, [field]: value }));
  };

  const handleAddInterview = async () => {
    try {
      const payload = {
        title: interview.title,
        job_role: interview.job_role,
        description: interview.description,
        status: interview.status,
        username: USERNAME
      };

      if (interview.id) {
        await apiRequest(`/interview?id=eq.${interview.id}`, 'PATCH', payload);
      } else {
        await apiRequest('/interview', 'POST', payload);
      }
      
      navigate("/Interviews");
    } catch (err) {
      console.error("Failed to save interview:", err);
    }
  };

  const handleCancel = () => {
    navigate("/Interviews");
  };

  const isSubmitDisabled = !interview.title || !interview.job_role || !interview.description;

  return (
    <FormCard
      title={editingInterview ? 'Edit Interview' : 'Add New Interview'}
      backButtonText="Back to interviews"
      onBack={handleCancel}
      onSubmit={handleAddInterview}
      onCancel={handleCancel}
      submitButtonText={editingInterview ? 'Update Interview' : 'Add Interview'}
      cancelButtonText="Cancel"
      isSubmitDisabled={isSubmitDisabled}
    >
      <>
        {/* Title Field */}
        <div className="mb-4">
          <label className="form-label fw-bold">
            Title <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            value={interview.title}
            onChange={(e) => updateInterview('title', e.target.value)}
            placeholder="Interview Title"
            className="form-control form-control-lg"
          />
        </div>

        {/* Job Role Field */}
        <div className="mb-4">
          <label className="form-label fw-bold">
            Job Role <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            value={interview.job_role}
            onChange={(e) => updateInterview('job_role', e.target.value)}
            placeholder="Job Role"
            className="form-control form-control-lg"
          />
        </div>

        {/* Description Field */}
        <div className="mb-4">
          <label className="form-label fw-bold">
            Description <span className="text-danger">*</span>
          </label>
          <textarea
            value={interview.description}
            onChange={(e) => updateInterview('description', e.target.value)}
            placeholder="Interview Description"
            className="form-control"
            rows={5}
          />
        </div>

        {/* Status Field */}
        <div className="mb-0">
          <label className="form-label fw-bold">
            Status <span className="text-danger">*</span>
          </label>
          <select
            value={interview.status}
            onChange={(e) => updateInterview('status', e.target.value)}
            className="form-select form-select-lg"
          >
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
          </select>
        </div>
      </>
    </FormCard>
  );
};

export default AddInterview;
