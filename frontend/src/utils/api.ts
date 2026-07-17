const API_BASE_URL = import.meta.env.DEV 
  ? 'http://localhost:8000/api' 
  : '/api';

const getHeaders = () => {
  const token = localStorage.getItem('attendai_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  // Authentication
  async signup(data: any) {
    const res = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Signup failed');
    }
    return res.json();
  },

  async login(data: any) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Login failed');
    }
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch profile');
    return res.json();
  },

  async updateProfile(data: any) {
    const res = await fetch(`${API_BASE_URL}/auth/update`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Update failed');
    }
    return res.json();
  },

  async changePassword(data: any) {
    const res = await fetch(`${API_BASE_URL}/auth/password`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Password change failed');
    }
    return res.json();
  },

  async deleteAccount() {
    const res = await fetch(`${API_BASE_URL}/auth/delete`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete account');
    return res.json();
  },

  // Subjects
  async getSubjects() {
    const res = await fetch(`${API_BASE_URL}/subjects`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch subjects');
    return res.json();
  },

  async createSubject(data: any) {
    const res = await fetch(`${API_BASE_URL}/subjects`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create subject');
    return res.json();
  },

  async deleteSubject(id: number) {
    const res = await fetch(`${API_BASE_URL}/subjects/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete subject');
    return res.json();
  },

  // Timetable
  async getTimetable() {
    const res = await fetch(`${API_BASE_URL}/timetable`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch timetable');
    return res.json();
  },

  async createTimetableSlot(data: any) {
    const res = await fetch(`${API_BASE_URL}/timetable`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to create timetable slot');
    }
    return res.json();
  },

  async deleteTimetableSlot(id: number) {
    const res = await fetch(`${API_BASE_URL}/timetable/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete slot');
    return res.json();
  },

  async importTimetable(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const token = localStorage.getItem('attendai_token');
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE_URL}/timetable/import`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Timetable import failed');
    }
    return res.json();
  },

  // Holidays
  async getHolidays() {
    const res = await fetch(`${API_BASE_URL}/holidays`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch holidays');
    return res.json();
  },

  async createHoliday(data: any) {
    const res = await fetch(`${API_BASE_URL}/holidays`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create holiday');
    return res.json();
  },

  async deleteHoliday(id: number) {
    const res = await fetch(`${API_BASE_URL}/holidays/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete holiday');
    return res.json();
  },

  async importHolidays(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const token = localStorage.getItem('attendai_token');
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE_URL}/holidays/import`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Holidays import failed');
    }
    return res.json();
  },

  // Attendance
  async getAttendanceRecords(startDate?: string, endDate?: string) {
    let url = `${API_BASE_URL}/attendance`;
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (params.toString()) url += `?${params.toString()}`;

    const res = await fetch(url, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch attendance');
    return res.json();
  },

  async logAttendance(data: any) {
    const res = await fetch(`${API_BASE_URL}/attendance`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to log attendance');
    return res.json();
  },

  async logBulkAttendance(records: any[]) {
    const res = await fetch(`${API_BASE_URL}/attendance/bulk`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(records),
    });
    if (!res.ok) throw new Error('Failed to bulk log attendance');
    return res.json();
  },

  // Dashboard
  async getDashboardSummary() {
    const res = await fetch(`${API_BASE_URL}/dashboard/summary`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch dashboard summary');
    return res.json();
  },

  // Simulations
  async simulateWhatIf(data: { bunk_tomorrow?: boolean; bunk_next_week?: boolean; attend_every_class_next_week?: boolean }) {
    const res = await fetch(`${API_BASE_URL}/simulate/what-if`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('What-if simulation failed');
    return res.json();
  },

  async predictFuture(data: { target_date: string }) {
    const res = await fetch(`${API_BASE_URL}/simulate/predict`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Prediction failed');
    }
    return res.json();
  },

  // AI Advisor
  async queryAI(message: string) {
    const res = await fetch(`${API_BASE_URL}/ai/query`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message }),
    });
    if (!res.ok) throw new Error('AI query failed');
    return res.json();
  },

  // Backup & Restore
  async getBackup() {
    const res = await fetch(`${API_BASE_URL}/settings/backup`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to export backup');
    return res.json();
  },

  async restoreBackup(data: any) {
    const res = await fetch(`${API_BASE_URL}/settings/restore`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to restore backup');
    }
    return res.json();
  },
};
