import API from "./config";

export const getHospitals = () => API.get("/hospitals");
export const getHospitalById = (id) => API.get(`/hospitals/${id}`);
export const getDepartments = (id) => API.get(`/hospitals/${id}/departments`);