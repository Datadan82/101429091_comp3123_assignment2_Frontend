import React, { useState } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Avatar,
  Stack,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axiosClient';

const BACKEND_URL = 'http://localhost:5000';

export default function EmployeeList() {
  const queryClient = useQueryClient();

  // ---------- SEARCH ----------
  const [searchForm, setSearchForm] = useState({
    department: '',
    position: '',
  });
  const [filters, setFilters] = useState({
    department: '',
    position: '',
  });

  const onChangeSearch = e => {
    setSearchForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const applySearch = e => {
    e.preventDefault();
    setFilters({
      department: searchForm.department.trim(),
      position: searchForm.position.trim(),
    });
  };

  const clearSearch = () => {
    setSearchForm({ department: '', position: '' });
    setFilters({ department: '', position: '' });
  };

  // ---------- FETCH EMPLOYEES ----------
  const {
    data: employees = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['employees', filters],
    queryFn: async () => {
      const hasFilters = filters.department || filters.position;
      const url = hasFilters ? '/employees/search' : '/employees';
      const res = await api.get(url, {
        params: {
          department: filters.department || undefined,
          position: filters.position || undefined,
        },
      });
      return res.data;
    },
  });

  // ---------- ADD EMPLOYEE ----------
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    department: '',
    position: '',
    salary: '',
  });
  const [formPhoto, setFormPhoto] = useState(null);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  const onChange = e => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const addEmployeeMutation = useMutation({
    mutationFn: async newEmp => {
      const fd = new FormData();
      fd.append('firstName', newEmp.firstName);
      fd.append('lastName', newEmp.lastName);
      fd.append('email', newEmp.email);
      fd.append('department', newEmp.department);
      fd.append('position', newEmp.position);
      fd.append('salary', newEmp.salary);

      if (formPhoto) {
        fd.append('photo', formPhoto);
      }

      const res = await api.post('/employees', fd);
      return res.data;
    },
    onSuccess: () => {
      setForm({
        firstName: '',
        lastName: '',
        email: '',
        department: '',
        position: '',
        salary: '',
      });
      setFormPhoto(null);
      setAddError('');
      setAddSuccess('Employee added successfully.');
      queryClient.invalidateQueries(['employees']);
    },
    onError: err => {
      console.error('ADD EMPLOYEE ERROR:', err.response?.data || err.message);
      setAddSuccess('');
      setAddError(
        err.response?.data?.message ||
          JSON.stringify(err.response?.data || err.message)
      );
    },
  });

  const onSubmitAdd = e => {
    e.preventDefault();
    setAddError('');
    setAddSuccess('');
    addEmployeeMutation.mutate(form);
  };

  // ---------- EDIT EMPLOYEE ----------
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    department: '',
    position: '',
    salary: '',
  });
  const [editPhoto, setEditPhoto] = useState(null);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  const startEdit = emp => {
    setEditingId(emp._id);
    setEditForm({
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      department: emp.department || '',
      position: emp.position || '',
      salary: emp.salary?.toString() || '',
    });
    setEditPhoto(null);
    setEditError('');
    setEditSuccess('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError('');
    setEditSuccess('');
    setEditPhoto(null);
  };

  const onChangeEdit = e => {
    setEditForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const updateEmployeeMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const fd = new FormData();
      fd.append('firstName', data.firstName);
      fd.append('lastName', data.lastName);
      fd.append('email', data.email);
      fd.append('department', data.department);
      fd.append('position', data.position);
      fd.append('salary', data.salary);

      if (editPhoto) {
        fd.append('photo', editPhoto);
      }

      const res = await api.put(`/employees/${id}`, fd);
      return res.data;
    },
    onSuccess: () => {
      setEditSuccess('Employee updated successfully.');
      setEditError('');
      setEditingId(null);
      setEditPhoto(null);
      queryClient.invalidateQueries(['employees']);
    },
    onError: err => {
      console.error('EDIT EMPLOYEE ERROR:', err.response?.data || err.message);
      setEditSuccess('');
      setEditError(
        err.response?.data?.message ||
          JSON.stringify(err.response?.data || err.message)
      );
    },
  });

  const onSubmitEdit = e => {
    e.preventDefault();
    if (!editingId) return;
    updateEmployeeMutation.mutate({ id: editingId, data: editForm });
  };

  // ---------- DELETE ----------
  const deleteEmployeeMutation = useMutation({
    mutationFn: async id => {
      await api.delete(`/employees/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['employees']);
    },
    onError: err => {
      console.error('DELETE EMPLOYEE ERROR:', err.response?.data || err.message);
      alert(
        err.response?.data?.message ||
          JSON.stringify(err.response?.data || err.message)
      );
    },
  });

  const handleDelete = id => {
    const yes = window.confirm('Are you sure you want to delete this employee?');
    if (!yes) return;
    deleteEmployeeMutation.mutate(id);
  };

  // ---------- UI ----------
  if (isLoading) return <Typography>Loading employees...</Typography>;
  if (isError)
    return (
      <Alert severity="error">Error loading employees: {error.message}</Alert>
    );

  return (
    <Box mt={2}>
      <Typography variant="h5" mb={2} fontWeight={600}>
        Employees
      </Typography>

      {/* SEARCH + ADD */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} mb={3}>
        {/* Search card */}
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="subtitle1" fontWeight={600} mb={1}>
            Search Employees
          </Typography>
          <Box component="form" onSubmit={applySearch}>
            <TextField
              fullWidth
              label="Department"
              name="department"
              margin="dense"
              size="small"
              value={searchForm.department}
              onChange={onChangeSearch}
            />
            <TextField
              fullWidth
              label="Position"
              name="position"
              margin="dense"
              size="small"
              value={searchForm.position}
              onChange={onChangeSearch}
            />
            <Stack direction="row" spacing={1} mt={1}>
              <Button type="submit" variant="contained" size="small">
                Apply
              </Button>
              <Button
                type="button"
                variant="outlined"
                size="small"
                onClick={clearSearch}
              >
                Clear
              </Button>
            </Stack>
            <Typography variant="caption" display="block" mt={1}>
              {filters.department || filters.position
                ? `Active filters: ${
                    filters.department ? `Dept=${filters.department} ` : ''
                  }${filters.position ? `Pos=${filters.position}` : ''}`
                : 'No filters applied.'}
            </Typography>
          </Box>
        </Paper>

        {/* Add card */}
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="subtitle1" fontWeight={600} mb={1}>
            Add Employee
          </Typography>
          <Box component="form" onSubmit={onSubmitAdd}>
            <TextField
              fullWidth
              label="First Name"
              name="firstName"
              margin="dense"
              size="small"
              value={form.firstName}
              onChange={onChange}
              required
            />
            <TextField
              fullWidth
              label="Last Name"
              name="lastName"
              margin="dense"
              size="small"
              value={form.lastName}
              onChange={onChange}
              required
            />
            <TextField
              fullWidth
              label="Email"
              name="email"
              type="email"
              margin="dense"
              size="small"
              value={form.email}
              onChange={onChange}
              required
            />
            <TextField
              fullWidth
              label="Department"
              name="department"
              margin="dense"
              size="small"
              value={form.department}
              onChange={onChange}
              required
            />
            <TextField
              fullWidth
              label="Position"
              name="position"
              margin="dense"
              size="small"
              value={form.position}
              onChange={onChange}
              required
            />
            <TextField
              fullWidth
              label="Salary"
              name="salary"
              type="number"
              margin="dense"
              size="small"
              value={form.salary}
              onChange={onChange}
              required
            />

            <Button
              variant="outlined"
              component="label"
              size="small"
              sx={{ mt: 1 }}
            >
              Upload Photo
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={e => setFormPhoto(e.target.files[0] || null)}
              />
            </Button>

            {addSuccess && (
              <Alert severity="success" sx={{ mt: 1 }}>
                {addSuccess}
              </Alert>
            )}
            {addError && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {addError}
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              fullWidth
              sx={{ mt: 2 }}
              disabled={addEmployeeMutation.isLoading}
            >
              {addEmployeeMutation.isLoading ? 'Saving...' : 'Add Employee'}
            </Button>
          </Box>
        </Paper>
      </Stack>

      {/* EDIT FORM */}
      {editingId && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="subtitle1" fontWeight={600} mb={1}>
            Edit Employee
          </Typography>
          <Box component="form" onSubmit={onSubmitEdit}>
            <TextField
              fullWidth
              label="First Name"
              name="firstName"
              margin="dense"
              size="small"
              value={editForm.firstName}
              onChange={onChangeEdit}
              required
            />
            <TextField
              fullWidth
              label="Last Name"
              name="lastName"
              margin="dense"
              size="small"
              value={editForm.lastName}
              onChange={onChangeEdit}
              required
            />
            <TextField
              fullWidth
              label="Email"
              name="email"
              type="email"
              margin="dense"
              size="small"
              value={editForm.email}
              onChange={onChangeEdit}
              required
            />
            <TextField
              fullWidth
              label="Department"
              name="department"
              margin="dense"
              size="small"
              value={editForm.department}
              onChange={onChangeEdit}
              required
            />
            <TextField
              fullWidth
              label="Position"
              name="position"
              margin="dense"
              size="small"
              value={editForm.position}
              onChange={onChangeEdit}
              required
            />
            <TextField
              fullWidth
              label="Salary"
              name="salary"
              type="number"
              margin="dense"
              size="small"
              value={editForm.salary}
              onChange={onChangeEdit}
              required
            />

            <Button
              variant="outlined"
              component="label"
              size="small"
              sx={{ mt: 1 }}
            >
              Change Photo
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={e => setEditPhoto(e.target.files[0] || null)}
              />
            </Button>

            {editSuccess && (
              <Alert severity="success" sx={{ mt: 1 }}>
                {editSuccess}
              </Alert>
            )}
            {editError && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {editError}
              </Alert>
            )}

            <Stack direction="row" spacing={1} mt={2}>
              <Button
                type="submit"
                variant="contained"
                disabled={updateEmployeeMutation.isLoading}
              >
                {updateEmployeeMutation.isLoading ? 'Saving...' : 'Save'}
              </Button>
              <Button variant="outlined" onClick={cancelEdit}>
                Cancel
              </Button>
            </Stack>
          </Box>
        </Paper>
      )}

      {/* TABLE */}
      <Paper>
        {employees.length === 0 ? (
          <Typography p={2} fontWeight={600}>
            No employees found.
          </Typography>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Photo</TableCell>
                <TableCell>First Name</TableCell>
                <TableCell>Last Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Position</TableCell>
                <TableCell>Salary</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.map(emp => (
                <TableRow key={emp._id}>
                  <TableCell>
                    {emp.photo ? (
                      <Avatar
                        src={`${BACKEND_URL}${emp.photo}`}
                        alt={`${emp.firstName} ${emp.lastName}`}
                      />
                    ) : (
                      <Avatar>{emp.firstName?.[0]}</Avatar>
                    )}
                  </TableCell>
                  <TableCell>{emp.firstName}</TableCell>
                  <TableCell>{emp.lastName}</TableCell>
                  <TableCell>{emp.email}</TableCell>
                  <TableCell>{emp.department}</TableCell>
                  <TableCell>{emp.position}</TableCell>
                  <TableCell>{emp.salary}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => startEdit(emp)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => handleDelete(emp._id)}
                      >
                        Delete
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
}


