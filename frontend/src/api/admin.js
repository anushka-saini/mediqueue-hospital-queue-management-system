import API from "./config";

export const getAdminStats = () => API.get("/admin/stats");
export const getAllDoctors = () => API.get("/admin/doctors");
export const approveDoctor = (id) => API.put(`/admin/doctors/approve/${id}`);
export const rejectDoctor = (id) => API.put(`/admin/doctors/reject/${id}`);
export const getAllPatients = () => API.get("/admin/patients");
export const getAllBookings = () => API.get("/admin/bookings");
export const getAllHospitals = () => API.get("/admin/hospitals");