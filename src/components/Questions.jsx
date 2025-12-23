import React, { useState, useEffect } from "react";
import "../css/Questions.css";
import "bootstrap/dist/css/bootstrap.min.css";
import { useNavigate } from "react-router-dom";
import { Edit3, Trash2 } from "lucide-react";
import AddButton from "../reusableComponents/AddBtn";
import SearchBar from "../reusableComponents/SearchBar";

// API configuration
const API_BASE_URL = 'https://comp2140a2.uqcloud.net/api';
const JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw'; 
const USERNAME = 's4932506'; 

function Questions() {
  const [expandedItems, setExpandedItems] = useState({});
  const [interviews, setInterviews] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(""); // Search state
  const navigate = useNavigate();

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

  // Load interviews and questions from API
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Load interviews
        const interviewsData = await apiRequest(`/interview?username=eq.${USERNAME}`);
        setInterviews(interviewsData);

        // Load all questions
        const questionsData = await apiRequest(`/question?username=eq.${USERNAME}`);
        setQuestions(questionsData);
      } catch (err) {
        console.error("Failed to load data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Group questions by interview
  const getQuestionsByInterview = () => {
    return interviews.map(interview => ({
      ...interview,
      questions: questions
        .filter(q => q.interview_id === interview.id)
        .sort((a, b) => a.id - b.id) // preserve creation order
    }));
  };


  // ---------------- Filtered Interviews ----------------
  const interviewsWithQuestions = getQuestionsByInterview().map(interview => {
    const filteredQuestions = interview.questions.filter(q => 
      q.question.toLowerCase().includes(query.toLowerCase())
    );
    return { ...interview, questions: filteredQuestions };
  }).filter(interview =>
    interview.title.toLowerCase().includes(query.toLowerCase()) || interview.questions.length > 0
  );



// ---------------- Handlers ----------------
  // Navigate to AddQuestions for new form
  const goToAddQuestion = () => {
    navigate("/AddQuestions");
  };

  // Edit existing question
  const editQuestion = (question) => {
    navigate("/AddQuestions", {
      state: { questionToEdit: question }
    });
  };

  // Delete Interview
  const handleDelete = async (questionId) => {
    if (window.confirm("Are you sure you want to delete this applicant?")) {
      try {
        console.log("Deleting applicant:", questionId);
        await apiRequest(`/question?id=eq.${questionId}`, 'DELETE');
        console.log("Successfully deleted applicant");
        
        // Optimistically update UI
        setQuestions(prev => prev.filter(a => a.id !== questionId));
        
      } catch (err) {
        console.error("Failed to delete applicant:", err);
        alert(`Failed to delete applicant: ${err.message}`);
        
      }
    }
  };

  if (loading) {
    return (
      <div className="questions-container">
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
        <h1>Questions</h1>
        <AddButton label="Add Question" onClick={goToAddQuestion} />
      </div>
      <div className="question-searchbar">
        <SearchBar query={query} setQuery={setQuery} activePage="main" />
      </div>

      <div className="preview-questions-container">
        {interviewsWithQuestions.length > 0 ? (
          interviewsWithQuestions.map((interview) => (
            <div key={interview.id} className="form-table mb-4 border p-3 rounded">
              {/* Interview Header */}
              <div
                className="form-header d-flex justify-content-between align-items-center mb-2"
                onClick={() =>
                  setExpandedItems((prev) => ({
                    ...prev,
                    [interview.id]: !prev[interview.id],
                  }))
                }
                style={{ cursor: "pointer" }}
              >
                <div>
                  <div className="question-title">{interview.title} Questions</div>
                  <p className="text-muted mb-1 question-description">{interview.description}</p>
                  <div className="d-flex align-items-center gap-3 badgeCount">
                    <span className={`badge ${
                      interview.status === 'Published' ? 'bg-success' :
                      interview.status === 'Draft' ? 'bg-warning text-dark' : 'bg-secondary'
                    }`}>
                      {interview.status}
                    </span>
                    <small className="text-muted countQuestions">
                      {interview.questions.length} question{interview.questions.length !== 1 ? 's' : ''}
                    </small>
                  </div>
                </div>

                <div className="d-flex align-items-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    fill="currentColor"
                    className={`bi bi-chevron-down ${
                      expandedItems[interview.id] ? "rotated" : ""
                    }`}
                    viewBox="0 0 16 16"
                    style={{ 
                      transition: "transform 0.2s",
                      transform: expandedItems[interview.id] ? "rotate(180deg)" : "rotate(0deg)"
                    }}
                  >
                    <path
                      fillRule="evenodd"
                      d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708"
                    />
                  </svg>
                </div>
              </div>

              {/* Questions List */}
              {expandedItems[interview.id] && (
                <div className="mt-3">
                  {interview.questions.length > 0 ? (
                    interview.questions.map((question, qIndex) => (
                      <div
                        key={question.id}
                        className="person-item mb-2 p-3 border rounded d-flex justify-content-between align-items-start"
                      >
                        <div className="flex-grow-1">
                          <div className="name mb-2">
                            <strong>{qIndex + 1}. {question.question || "Untitled Question"}</strong>
                          </div>
                          
                          {/* Difficulty Badge */}
                          <span
                            className={`badge px-2 py-1 rounded ${
                              question.difficulty === "Easy"
                                ? "bg-success text-white"
                                : question.difficulty === "Intermediate"
                                ? "bg-warning text-dark"
                                : "bg-danger text-white"
                            }`}
                          >
                            {question.difficulty}
                          </span>
                        </div>

                        {/* Action Buttons */}
                        <div className="d-flex align-items-center gap-2">
                          <Edit3
                            size={18}
                            className="text-primary"
                            style={{ cursor: "pointer" }}
                            onClick={() => editQuestion(question)}
                            title="Edit Question"
                          />
                          <Trash2
                            size={18}
                            className="text-danger"
                            style={{ cursor: "pointer" }}
                            onClick={() => handleDelete(question.id)}
                            title="Delete Question"
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-3 text-muted">
                      <p>No questions added yet for this interview.</p>
                      <button 
                        className="btn btn-outline-primary btn-sm"
                        onClick={goToAddQuestion}
                      >
                        Add First Question
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="text-center py-5">
            <h5>No interviews found</h5>
            <p className="text-muted">Create an interview first, then add questions to it.</p>
            <button 
              className="btn btn-primary"
              onClick={() => navigate("/AddInterview")}
            >
              Create Interview
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Questions;