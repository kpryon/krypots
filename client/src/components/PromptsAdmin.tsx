import React, { useEffect, useState } from 'react';
import { Box, Paper, TextField, Typography, Stack, Button, Alert } from '@mui/material';
import axios from 'axios';
import { API_ENDPOINTS } from '../config/api';

interface PromptsShape {
  systemPrompt: string;
  quickPrompts: {
    themes: string;
    patterns: string;
    summary: string;
  };
}

const PromptsAdmin: React.FC = () => {
  const [prompts, setPrompts] = useState<PromptsShape>({
    systemPrompt: '',
    quickPrompts: { themes: '', patterns: '', summary: '' },
  });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axios.get(API_ENDPOINTS.prompts);
        setPrompts(data);
        setLoaded(true);
      } catch (e: any) {
        setError(e?.message || 'Failed to load prompts');
      }
    };
    load();
  }, []);

  const handleChange = (field: keyof PromptsShape, value: any) => {
    setPrompts((prev) => ({ ...prev, [field]: value }));
  };

  const handleQuickChange = (key: keyof PromptsShape['quickPrompts'], value: string) => {
    setPrompts((prev) => ({ ...prev, quickPrompts: { ...prev.quickPrompts, [key]: value } }));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await axios.put(API_ENDPOINTS.prompts, prompts);
      setPrompts(data.prompts);
      setSuccess('Prompts saved');
    } catch (e: any) {
      setError(e?.message || 'Failed to save prompts');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>Prompts Admin</Typography>
      {!loaded && !error && <Typography>Loading...</Typography>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>System Prompt</Typography>
        <TextField
          fullWidth
          multiline
          minRows={6}
          value={prompts.systemPrompt}
          onChange={(e) => handleChange('systemPrompt', e.target.value)}
        />
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>Quick Prompts</Typography>
        <Stack spacing={2}>
          <TextField
            label="Themes"
            fullWidth
            multiline
            minRows={3}
            value={prompts.quickPrompts.themes}
            onChange={(e) => handleQuickChange('themes', e.target.value)}
          />
          <TextField
            label="Patterns"
            fullWidth
            multiline
            minRows={3}
            value={prompts.quickPrompts.patterns}
            onChange={(e) => handleQuickChange('patterns', e.target.value)}
          />
          <TextField
            label="Summary"
            fullWidth
            multiline
            minRows={3}
            value={prompts.quickPrompts.summary}
            onChange={(e) => handleQuickChange('summary', e.target.value)}
          />
        </Stack>
      </Paper>

      <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
        <Button variant="contained" onClick={save} disabled={saving}>Save</Button>
      </Stack>
    </Box>
  );
};

export default PromptsAdmin;


