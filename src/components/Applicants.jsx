import React, { useState, useEffect } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "../css/Applicant.css";
import { useNavigate } from "react-router-dom";
import { Edit3, Trash2 } from "lucide-react";
import AddButton from "../reusableComponents/AddBtn";
import SearchBar from "../reusableComponents/SearchBar";

// API configuration
const API_BASE_URL = 'https://comp2140a2.uqcloud.net/api';
const JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw'; 
const USERNAME = 's4932506'; 

function Applicants() {
  const [applicants, setApplicants] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(""); // <-- search state
  const navigate = useNavigate();

  //States for popup 
  const [showPopup, setShowPopup] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState(null);


  const goToAddApplicants = () => {
    navigate("/AddApplicants");
  };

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
    }
    const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);
    
    // Handle empty responses 
    const contentType = res.headers.get('content-type');
    if (method === 'DELETE' || res.status === 204 || !contentType?.includes('application/json')) {
      return null; // Return null for successful DELETE or empty responses
    }
    
    // Only try to parse JSON if we expect JSON content
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  };

  // Load applicants, interviews, questions, answer from API
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        console.log("Loading applicants, interviews, questions, and answers...");
  
        const applicantsData = await apiRequest(`/applicant?username=eq.${USERNAME}`);
        console.log("Loaded applicants:", applicantsData);
        setApplicants(applicantsData || []);
  
        const interviewsData = await apiRequest(`/interview?username=eq.${USERNAME}`);
        console.log("Loaded interviews:", interviewsData);
        setInterviews(interviewsData || []);
  
        const answerData = await apiRequest(`/applicant_answer?username=eq.${USERNAME}`);
        console.log("Loaded answers:", answerData);
        setAnswers(answerData || []);
  
        const questionsData = await apiRequest(`/question?username=eq.${USERNAME}`);
        console.log("Loaded questions:", questionsData);
        setQuestions(questionsData || []);
  
      } catch (err) {
        console.error("Failed to load data:", err);
        alert(`Failed to load data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
  
    loadData();
  }, []);

// Refresh data when the component becomes visible again
useEffect(() => {
  const handleVisibilityChange = () => {
    if (!document.hidden) {
      // Page is visible again, refresh the data
      console.log("Page visible again, refreshing data...");
      const refreshData = async () => {
        try {
          const applicantsData = await apiRequest(`/applicant?username=eq.${USERNAME}`);
          setApplicants(applicantsData || []);

          const answerData = await apiRequest(`/applicant_answer?username=eq.${USERNAME}`);
          setAnswers(answerData || []);
          console.log("Data refreshed successfully");
        } catch (err) {
          console.error("Failed to refresh data:", err);
        }
      };
      refreshData();
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, []);

// To disable background from scrolliing if there is a popup model"
useEffect(() => {
  if (showPopup) {
    document.body.style.overflow = "hidden"; // disable background scroll
  } else {
    document.body.style.overflow = "auto"; // re-enable scroll
  }

  return () => {
    document.body.style.overflow = "auto"; // cleanup in case component unmounts
  };
}, [showPopup]);


  // Get interview name by ID
  const getInterviewName = (interviewId) => {
    const interview = interviews.find(i => i.id === interviewId);
    return interview ? interview.title : "Unknown Interview";
  };

  // Delete applicant
  const handleDelete = async (applicantId) => {
    if (window.confirm("Are you sure you want to delete this applicant?")) {
      try {
        console.log("Deleting applicant:", applicantId);
        await apiRequest(`/applicant?id=eq.${applicantId}`, 'DELETE');
        console.log("Successfully deleted applicant");
        
        // Optimistically update UI
        setApplicants(prev => prev.filter(a => a.id !== applicantId));
        
      } catch (err) {
        console.error("Failed to delete applicant:", err);
        alert(`Failed to delete applicant: ${err.message}`);
        
      }
    }
  };

  // Edit applicant - navigate to AddApplicants with the applicant data
  const handleEdit = (applicant) => {
    console.log("Editing applicant:", applicant);
    navigate("/AddApplicants", {
      state: { 
        applicantToEdit: applicant
      }
    });
  };


  //Popup Function
  const questionAnswerPopup = async (applicant) => {
    try {
      // Refresh answers for this applicant before showing popup
      const freshAnswers = await apiRequest(`/applicant_answer?username=eq.${USERNAME}&applicant_id=eq.${applicant.id}`);
      
      // Update the answers state with fresh data
      setAnswers(prev => {
        // Remove old answers for this applicant and add fresh ones
        const filtered = prev.filter(a => a.applicant_id !== applicant.id);
        return [...filtered, ...(freshAnswers || [])];
      });

      // Update interview_status if any answers exist
      const updatedApplicant = { ...applicant };
      if (freshAnswers && freshAnswers.length > 0 && updatedApplicant.interview_status === "Not Started") {
        updatedApplicant.interview_status = "Completed";
      }
      
      setSelectedApplicant(applicant);
      setShowPopup(true);
    } catch (err) {
      console.error("Failed to refresh answers:", err);
      // Still show popup even if refresh fails
      setSelectedApplicant(applicant);
      setShowPopup(true);
    }
  };

  //Generate Interview Link
  const generateLink = (applicant) => {
    // Get interview info for this applicant
    const interview = interviews.find(i => i.id === applicant.interview_id);
    if (!interview) {
      alert("Interview not found for this applicant");
      return;
    }
  
    // Construct a link
    const link = `${window.location.origin}/takeInterview?applicantId=${applicant.id}&interviewType=${encodeURIComponent(interview.title)}`;
  
    // Copy to clipboard
    navigator.clipboard.writeText(link)
      .then(() => alert("Interview link copied to clipboard!"))
      .catch(() => alert("Failed to copy link"));
  };

    // ---------------- Filtered Applicant based on search query ----------------
    const filteredApplicants = applicants.filter((applicant) => {
      const interviewName = getInterviewName(applicant.interview_id).toLowerCase();
      const searchStr = query.toLowerCase();

      return (
        applicant.firstname.toLowerCase().includes(searchStr) ||
        applicant.surname.toLowerCase().includes(searchStr) ||
        applicant.email_address.toLowerCase().includes(searchStr) ||
        applicant.phone_number.toLowerCase().includes(searchStr) ||
        interviewName.includes(searchStr)
      );
    });


  if (loading) {
    return (
      <div className="container">
        <div className="d-flex justify-content-center align-items-center" style={{ height: '200px' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- UI ----------------
  return (
    <div className="container">
      <div className="header d-flex justify-content-between align-items-center mb-3">
        <h1>Applicants ({applicants.length})</h1>
        <div className="d-flex gap-2">
        <AddButton label="Add Applicant" onClick={goToAddApplicants} />
        </div>
      </div>
      <SearchBar query={query} setQuery={setQuery} activePage="main" />
      <div className="row">
        {filteredApplicants.length > 0 ? (
          filteredApplicants.map((applicant) => (
            <div className="col-md-4 mb-4" key={applicant.id}>
              <div className="card shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="card-title">
                      {applicant.title} {applicant.firstname} {applicant.surname}
                    </h5>
                    <span
                      className={`badge ${
                        applicant.interview_status === "Completed"
                          ? "bg-success"
                          : applicant.interview_status === "Not Started"  
                          ? "bg-danger" :
                          "bg-warning text-dark"
                      }`}
                    >
                      {applicant.interview_status?.replace('_', ' ')}
                    </span>
                  </div>
                  
                  <div className="card-text">
                    <p className="mb-1">
                      <strong>Email:</strong> <br/>
                      <small>{applicant.email_address}</small>
                    </p>
                    <p className="mb-1">
                      <strong>Phone:</strong> <br/>
                      <small>{applicant.phone_number}</small>
                    </p>
                    <p className="mb-3">
                      <strong>Interview:</strong> <br/>
                      <small>{getInterviewName(applicant.interview_id)}</small>
                    </p>
                  </div>
                  
                  <div className="d-flex justify-content-end gap-2 mt-auto">
                    <Edit3
                      size={20}
                      className="text-primary"
                      style={{ cursor: "pointer" }}
                      onClick={() => handleEdit(applicant)}
                      title="Edit applicant"
                    />
                    <Trash2
                      size={20}
                      className="text-danger ms-2"
                      style={{ cursor: "pointer" }}
                      onClick={() => handleDelete(applicant.id)}
                      title="Delete applicant"
                    />
                  </div>
                  <div className="applicant-action-buttons">
                    <button onClick={() => questionAnswerPopup(applicant)}>
                        View Answers
                    </button>
                    <button onClick={() => generateLink(applicant)}>
                        Generate Link
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-12">
            <div className="text-center py-5">
              <h5>No applicants found</h5>
              <p className="text-muted">Get started by adding your first applicant.</p>
              <button className="btn btn-primary" onClick={goToAddApplicants}>
                Add Your First Applicant
              </button>
            </div>
          </div>
        )}
      </div>
  
      {/* ---------------- Popup Modal ---------------- */}
      {showPopup && selectedApplicant && (
        <div className="popup-backdrop" onClick={() => setShowPopup(false)}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
            <h5>Interview Answers for {selectedApplicant.firstname} {selectedApplicant.surname}</h5>
            <button className="btn-close mb-2" onClick={() => setShowPopup(false)}></button>
            
            <div className="interview-info mb-3">
              <p><strong>Interview:</strong> {getInterviewName(selectedApplicant.interview_id)}</p>
              <p><strong>Status:</strong> 
                <span className={`badge ms-2 ${
                  selectedApplicant.interview_status === "Completed"
                    ? "bg-success"
                    : selectedApplicant.interview_status === "Not Started"  
                    ? "bg-danger" :
                    "bg-warning text-dark"
                }`}>
                  {selectedApplicant.interview_status?.replace('_', ' ')}
                </span>
              </p>
            </div>
            
            <div className="answers-list">
              {(() => {
                // Get all questions for this applicant's interview
                const interviewQuestions = questions
                .filter(q => q.interview_id === selectedApplicant.interview_id)
                .slice() // copy to avoid mutating original
                .reverse(); // reverse order
                
                if (interviewQuestions.length === 0) {
                  return <p className="text-muted">No questions found for this interview.</p>;
                }
                
                return interviewQuestions.map((question, index) => {
                  const answer = answers.find(
                    (a) => a.applicant_id === selectedApplicant.id && a.question_id === question.id
                  );
                  
                  return (
                    <div key={question.id} className="mb-4 p-3 border rounded">
                      <p className="mb-2">
                        <strong>Q{index + 1}: {question.question}</strong>
                      </p>
                      <div className="answer-section">
                        {answer?.answer ? (
                          <div className="p-2 bg-light rounded">
                            <p className="mb-0"><strong>Answer:</strong> {answer.answer}</p>
                          </div>
                        ) : (
                          <div className="p-2 bg-light rounded text-muted">
                            <p className="mb-0"><em>No answer provided yet</em></p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
            
            <div className="modal-footer mt-3 d-flex justify-content-end">
              <button className="btn btn-secondary" onClick={() => setShowPopup(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
  
}

export default Applicants;