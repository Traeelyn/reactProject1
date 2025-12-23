import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./layoutComponents/Header";
import Footer from "./layoutComponents/Footer";
import Home from "./components/Home";
import Interviews from "./components/Interviews";
import AddInterview from "./components/AddInterview";
import Questions from "./components/Questions";
import Applicants from "./components/Applicants";
import AddQuestions from "./components/AddQuestions";
import AddApplicants from "./components/AddApplicants";
import TakeInterview from "./components/TakeInterview";

// Layout wrapper for pages that need header and footer
function Layout({ children }) {
  return (
    <div className="app-container">
      <Header />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

// Layout wrapper for pages that don't need header and footer
function NoLayout({ children }) {
  return (
    <div className="app-container">
      <main>{children}</main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        {/* Routes with header and footer */}
        <Route path="/" element={<Layout><Home /></Layout>} />
        <Route path="/Interviews" element={<Layout><Interviews /></Layout>} />
        <Route path="/AddInterview" element={<Layout><AddInterview /></Layout>} />
        <Route path="/Questions" element={<Layout><Questions /></Layout>} />
        <Route path="/AddQuestions" element={<Layout><AddQuestions /></Layout>} />
        <Route path="/Applicants" element={<Layout><Applicants /></Layout>}/>
        <Route path="/AddApplicants" element={<Layout><AddApplicants /></Layout>}/>
        
        {/* Route without header and footer */}
        <Route path="/TakeInterview" element={<NoLayout><TakeInterview /></NoLayout>}/>
      </Routes>
    </Router>
  );
}

export default App;