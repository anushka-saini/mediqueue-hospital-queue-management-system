import API from "./config";

export const createBooking = (data) => API.post("/booking", data);
export const getMyBookings = () => API.get("/booking/my");
export const cancelBooking = (id) => API.put(`/booking/cancel/${id}`);