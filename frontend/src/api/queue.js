import API from "./config";

export const markArrived = (id) => API.put(`/queue/arrive/${id}`);
export const getSmartQueue = (doctorId) => API.get(`/queue/smart/${doctorId}`);
export const getNextPatient = (doctorId) => API.get(`/queue/next/${doctorId}`);
export const updateStatus = (id, status) => API.put(`/queue/status/${id}`, { status });
export const skipPatient = (id) => API.put(`/queue/skip/${id}`);
export const getMyQueue = () => API.get("/queue/my");
export const markEmergency = (id, reason) => API.put(`/queue/emergency/${id}`, { reason });
export const confirmEmergency = (id) => API.put(`/queue/emergency/confirm/${id}`);