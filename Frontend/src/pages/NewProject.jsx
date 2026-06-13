import { useNavigate } from "react-router-dom";
import CreateProject from "../components/CreateProject";

export default function NewProject() {
  const navigate = useNavigate();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">New Web Service</h1>
        <p className="text-zinc-400 mt-1">Deploy a new web application from a GitHub repository.</p>
      </div>
      
      <CreateProject 
        onProjectCreated={(project) => {
          navigate(`/projects/${project.projectId || project._id}`);
        }} 
      />
    </div>
  );
}
