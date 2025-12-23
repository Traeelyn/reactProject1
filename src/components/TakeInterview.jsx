import "../css/takeInterview.css";
import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { pipeline } from "@huggingface/transformers";

const API_BASE_URL = "https://comp2140a2.uqcloud.net/api";
const JWT_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw";
const USERNAME = "s4932506";

const TakeInterview = () => {
  const location = useLocation();
  const navigate = useNavigate(); 
  
  const [applicant, setApplicants] = useState(location.state?.applicant || null);
  const [interviews, setInterviews] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState("intro");
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [transcription, setTranscription] = useState("");
  const [modelLoading, setModelLoading] = useState(true);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recognizerRef = useRef(null);
  const streamRef = useRef(null);

  // ---------------- API Helper ----------------
  const apiRequest = async (endpoint, method = "GET", body = null) => {
    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${JWT_TOKEN}`,
      },
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);

    const contentType = res.headers.get("content-type");
    if (
      method === "DELETE" ||
      res.status === 204 ||
      !contentType?.includes("application/json")
    ) {
      return null;
    }

    const text = await res.text();
    return text ? JSON.parse(text) : null;
  };

  // ---------------- Load interviews + questions + applicant ----------------
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
  
        let applicantData = applicant;
  
        // Block designed to handle a case when someone opens the TakeInterview page via a link instead of on the website
        if (!applicantData) {
          const params = new URLSearchParams(location.search);
          const applicantId = params.get("applicantId");
  
          if (!applicantId) {
            alert("No applicant specified");
            navigate("/Applicants");
            return;
          }
  
          const fetchedApplicant = await apiRequest(
            `/applicant?id=eq.${applicantId}`
          );
          applicantData = fetchedApplicant[0];
          setApplicants(applicantData);
        }
  
        const interviewsData = await apiRequest(
          `/interview?username=eq.${USERNAME}`
        );
        setInterviews(interviewsData);
  
        const questionsData = await apiRequest(
          `/question?username=eq.${USERNAME}`
        );
        setQuestions(questionsData);
  
        // Load existing answers for this applicant
        if (applicantData?.id) {
          const existingAnswers = await apiRequest(
            `/applicant_answer?applicant_id=eq.${applicantData.id}&username=eq.${USERNAME}`
          );
          setAnswers(existingAnswers || []);
          console.log("Loaded existing answers:", existingAnswers);
        }
  
      } catch (err) {
        console.error("Failed to load data:", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [location.state, location.search, applicant, navigate]);
  

  // ---------------- Load Whisper model once ----------------
  useEffect(() => {
    const loadModel = async () => {
      try {
        setModelLoading(true);
        console.log("Loading Whisper model...");
        
        recognizerRef.current = await pipeline(
          "automatic-speech-recognition",
          "Xenova/whisper-tiny.en",
        );
        
        console.log("Whisper model loaded successfully");
        setModelLoading(false);
      } catch (error) {
        console.error("Failed to load Whisper model:", error);
        setModelLoading(false);
      }
    };
    loadModel();
  }, []);

  // ---------------- Convert audio blob to format whisper expects ----------------
  const processAudioForWhisper = async (audioBlob) => {
    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      const audioContext = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: 16000 // Whisper expects 16kHz
      });
      
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Get mono audio data (Whisper expects mono)
      let audioData = audioBuffer.getChannelData(0);
      
      // Resample to 16kHz <-- commonly needed
      if (audioBuffer.sampleRate !== 16000) {
        const resampleRatio = 16000 / audioBuffer.sampleRate;
        const newLength = Math.floor(audioData.length * resampleRatio);
        const resampledData = new Float32Array(newLength);
        
        for (let i = 0; i < newLength; i++) {
          const srcIndex = Math.floor(i / resampleRatio);
          resampledData[i] = audioData[srcIndex] || 0;
        }
        audioData = resampledData;
      }

      return audioData;
    } catch (error) {
      console.error("Audio processing failed:", error);
      throw error;
    }
  };

   // ---------------- Start/Stop recording + transcribe ----------------
  const toggleRecord = async () => {
    if (recording) {
      // Stop recording
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      setRecording(false);
      return;
    }

    // Check if model is loaded
    if (modelLoading || !recognizerRef.current) {
      alert("Speech recognition model is still loading. Please wait...");
      return;
    }

    try {
      setRecording(true);
      setTranscription("Recording...");
      
      // Get user media <-- this is how user gains access to the browser mic ...getUserMedia asks permission from browsers mic
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
        } 
      });
      
      streamRef.current = stream;
      
      // Create MediaRecorder with better options
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
          ? 'audio/webm;codecs=opus' 
          : 'audio/webm'
      });
      
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        try {
          setTranscription("Processing...");
          
          const audioBlob = new Blob(audioChunksRef.current, { 
            type: recorder.mimeType 
          });
          
          console.log("Audio blob size:", audioBlob.size);
          
          if (audioBlob.size === 0) {
            setTranscription("No audio recorded");
            return;
          }

          // Process audio for Whisper
          const audioData = await processAudioForWhisper(audioBlob);
          console.log("Audio data length:", audioData.length);

          if (audioData.length === 0) {
            setTranscription("Failed to process audio");
            return;
          }

          // Run transcription
          const result = await recognizerRef.current(audioData);
          console.log("Transcription result:", result);
          
          setTranscription(result.text || "No speech detected");
          
        } catch (error) {
          console.error("Transcription failed:", error);
          setTranscription("Transcription failed. Please try again.");
        } finally {
          // Clean up stream
          if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
          }
        }
      };

      recorder.onerror = (event) => {
        console.error("MediaRecorder error:", event.error);
        setRecording(false);
        setTranscription("Recording error occurred");
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      
    } catch (error) {
      console.error("Failed to start recording:", error);
      setRecording(false);
      setTranscription("Failed to access microphone");
      
      if (error.name === 'NotAllowedError') {
        alert("Microphone permission denied. Please allow microphone access and try again.");
      } else if (error.name === 'NotFoundError') {
        alert("No microphone found. Please connect a microphone and try again.");
      }
    }
  };


  // Find interview and related questions
  const interview = interviews.find((i) => i.id === applicant?.interview_id);
  const interviewQuestions = questions.filter(
    (q) => q.interview_id === interview?.id
  );

  // ---------------- Progress Bar ----------------
  const ProgressBar = () => {
    const totalQuestions = interviewQuestions.length;
    const isInterviewCompleted = step === "completed";

    return (
      <div className="progress-container mb-4">
        <div className="d-flex justify-content-between align-items-center">
          {Array.from({ length: totalQuestions }, (_, index) => {
            const questionNumber = index + 1;
            const isCompleted = index < currentQIndex || isInterviewCompleted;
            const isCurrent = index === currentQIndex && !isInterviewCompleted;

            return (
              <React.Fragment key={index}>
                <div className="d-flex flex-column align-items-center">
                  <div
                    className={`progress-circle ${
                      isCompleted
                        ? "completed"
                        : isCurrent
                        ? "current"
                        : "pending"
                    }`}
                  >
                    {isCompleted ? "✓" : questionNumber}
                  </div>
                </div>
                <div
                  className="progress-line flex-grow-1 mx-2"
                  style={{
                    height: "4px",
                    backgroundColor:
                      index < currentQIndex || isInterviewCompleted
                        ? "#28a745"
                        : "#dee2e6",
                    borderRadius: "2px",
                    marginTop: "20px",
                  }}
                ></div>
              </React.Fragment>
            );
          })}

          <div className="d-flex flex-column align-items-center">
            <div
              className={`progress-circle ${
                isInterviewCompleted ? "completed" : "pending"
              }`}
            >
              {isInterviewCompleted ? "✓" : "○"}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ---------------- Save the transcripts ----------------
  const saveAnswer = async (answerText) => {
    if (!answerText || answerText === "Recording…" || !applicant || !interview) return;
  
    const currentQuestion = interviewQuestions[currentQIndex];
    if (!currentQuestion) return;
  
    try {
      const existing = await apiRequest(
        `/applicant_answer?applicant_id=eq.${applicant.id}&question_id=eq.${currentQuestion.id}&interview_id=eq.${interview.id}`
      );
  
      if (existing && existing.length > 0) {
        // Update existing answer
        await apiRequest(
          `/applicant_answer?id=eq.${existing[0].id}`,
          "PATCH",
          { answer: answerText }
        );
        console.log("Answer updated for question:", currentQuestion.id);
  
        // Update local state
        setAnswers(prev => 
          prev.map(a => 
            a.question_id === currentQuestion.id && a.applicant_id === applicant.id 
              ? { ...a, answer: answerText } 
              : a
          )
        );
  
      } else {
        // Insert new answer
        const newAnswerData = {
          interview_id: interview.id,
          question_id: currentQuestion.id,
          applicant_id: applicant.id,
          answer: answerText,
          username: USERNAME
        };
  
        const newAnswer = await apiRequest(`/applicant_answer`, "POST", newAnswerData);
        console.log("Answer saved for question:", currentQuestion.id);
  
        // Add to local state
        setAnswers(prev => [...prev, { 
          ...newAnswer, 
          answer: answerText, 
          question_id: currentQuestion.id,
          applicant_id: applicant.id,
          interview_id: interview.id
        }]);
      }
    } catch (err) {
      console.error("Failed to save/update answer:", err);
    }
  };


  

  //Block to handle the act of going to the next question
  const handleNext = async () => {
    if (!transcription || transcription === "Recording..." || transcription === "Processing..." || recording) {
      return;
    }
  
    // Save current answer before moving on
    await saveAnswer(transcription);
  
    if (currentQIndex < interviewQuestions.length - 1) {
      setCurrentQIndex(prev => prev + 1);
      setTranscription("");
    } else {
      // Update applicant's interview status to "Completed"
      try {
        await apiRequest(
          `/applicant?id=eq.${applicant.id}`,
          "PATCH",
          { interview_status: "Completed" }
        );
        console.log("Interview status updated to Completed");
      } catch (err) {
        console.error("Failed to update interview status:", err);
      }
      
      setStep("completed"); // Mark interview completed
    }
  };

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
    <div className="container border rounded takeinterview-container">
      {step === "intro" && (
        <>
          <h3>Welcome to Your Interview</h3>
          <div className="mt-3">
            <p>
              <strong>Applicant Details:</strong>
            </p>
            <p>
              {applicant?.title} {applicant?.firstname} {applicant?.surname}
            </p>
            <p>{applicant?.email_address}</p>
          </div>
          <div className="mt-3">
            <p>
              <strong>Interview:</strong>
            </p>
            <p>{interview?.title}</p>
            <p>{interview?.description}</p>
          </div>
          <button
            className="btn btn-primary mt-3"
            onClick={() => setStep("interview")}
          >
            Start Interview
          </button>
        </>
      )}

      {step === "interview" && (
        <>
          <h3 className="InterviewQuestions">Interview Questions</h3>
          <ProgressBar />

          <div className="question-section">
            <p className="mt-3 mb-4">
              <strong>
                Question {currentQIndex + 1} of {interviewQuestions.length}:
              </strong>
            </p>
            <div className="card p-3 mb-4">
              <p className="mb-0" style={{ fontSize: "18px" }}>
                {interviewQuestions[currentQIndex]?.question}
              </p>
            </div>
          </div>

          {/*Recording Section*/}
          <div className="recording-section mb-3">
            <button
              className={`takeInterviewBtn ${recording ? "recording" : ""}`}
              onClick={toggleRecord}
              disabled={modelLoading}
            >
              {/* Microphone Icon */}
              <svg className="btn-icon mic-icon" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
              
              {/* Stop Icon */}
              <svg className="btn-icon stop-icon" viewBox="0 0 24 24">
                <path d="M6 6h12v12H6z"/>
              </svg>
              
              <span className="btn-text">
                {recording ? "Stop Recording" : "Start Recording"}
              </span>
            </button>
            
            {recording && <span className="ms-2 text-danger">Recording…</span>}
          </div>

          {transcription && (
            <div className="mt-2 p-3 border rounded bg-light">
              <strong>Transcription:</strong>
              <p>{transcription}</p>
            </div>
          )}
          
          {/*Button to go to next question - disable if no transcription or if currently recording*/}
          <button
            className={`btn mt-3 ${
              transcription && transcription !== "Recording…" ? "btn-success" : "btn-secondary"
            }`}
            onClick={handleNext}
            disabled={!transcription || transcription === "Recording..." || recording || transcription === "Processing..."}
          >
            {currentQIndex < interviewQuestions.length - 1
              ? "Next Question"
              : "Finish Interview"}
          </button>
        </>
      )}

      {step === "completed" && (
        <>
          <h3>Interview Completed</h3>
          <p className="thankiew">
            Thank you for completing the interview for {interview?.job_role}!
          </p>
          <ProgressBar />
        </>
      )}
    </div>
  );
};

export default TakeInterview;