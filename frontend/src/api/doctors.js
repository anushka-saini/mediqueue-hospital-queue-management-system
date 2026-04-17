import API from "./config";

export const getDoctorsByDepartment = (hospitalId, department) =>
    API.get(`/doctors/department/${hospitalId}/${department}`);
export const registerDoctor = (data) => API.post("/doctors/register", data);
export const loginDoctor = (data) => API.post("/doctors/login", data);
