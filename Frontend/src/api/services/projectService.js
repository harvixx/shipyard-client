import api from "../axios";

const projectService = {
  getAll: async () => {
    const { data } = await api.get("/projects");
    return data;
  },

  getById: async (id) => {
    // Note: Current backend uses getProjects and then filtering on frontend.
    // Ideally we should have a /projects/:id endpoint. 
    // For now, we'll fetch all and filter to maintain compatibility with existing backend.
    const { data } = await api.get("/projects");
    return data.find(p => p._id === id);
  },

  deploy: async (projectData) => {
    const { data } = await api.post("/projects/deploy", projectData);
    return data;
  },

  detectSetup: async (githubUrl) => {
    const { data } = await api.get(`/projects/detect?url=${encodeURIComponent(githubUrl)}`);
    return data;
  },

  stop: async (id) => {
    const { data } = await api.post(`/projects/${id}/stop`);
    return data;
  },

  suspend: async (id) => {
    const { data } = await api.post(`/projects/${id}/suspend`);
    return data;
  },

  resume: async (id) => {
    const { data } = await api.post(`/projects/${id}/resume`);
    return data;
  },

  redeploy: async (id) => {
    const { data } = await api.post(`/projects/${id}/redeploy`);
    return data;
  },

  getHistory: async (id) => {
    const { data } = await api.get(`/projects/${id}/history`);
    return data;
  },

  rollback: async (id, deploymentId) => {
    const { data } = await api.post(`/projects/${id}/rollback/${deploymentId}`);
    return data;
  },

  update: async (id, projectData) => {
    const { data } = await api.put(`/projects/${id}`, projectData);
    return data;
  },

  delete: async (id) => {
    const { data } = await api.delete(`/projects/${id}`);
    return data;
  },


  getLogsUrl: (id, token) => {
    const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
    return `${baseUrl}/api/projects/${id}/logs?token=${token}`;
  }
};

export default projectService;
