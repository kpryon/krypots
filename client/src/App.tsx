import React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Container, Tabs, Tab, Box, Typography, Stack } from '@mui/material';
import RedditScraper from './components/RedditScraper';
import PromptsAdmin from './components/PromptsAdmin';

const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#2563eb', // Professional blue
      light: '#60a5fa',
      dark: '#1d4ed8',
    },
    secondary: {
      main: '#64748b', // Slate gray
      light: '#94a3b8',
      dark: '#475569',
    },
    background: {
      default: '#f8f9fa',
      paper: '#ffffff',
    },
    text: {
      primary: '#1a1a1a',
      secondary: '#5a5a5a',
    },
    divider: '#e2e8f0',
  },
  typography: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif',
    h4: {
      fontWeight: 600,
      letterSpacing: '-0.025em',
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
      fontSize: '0.875rem',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      color: '#64748b',
    },
    button: {
      textTransform: 'none',
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 6,
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
          border: '1px solid #e2e8f0',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            transform: 'translateY(-1px)',
          },
        },
        contained: {
          '&:hover': {
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            '&:hover fieldset': {
              borderColor: '#cbd5e0',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#2563eb',
              borderWidth: '1px',
            },
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          borderBottom: '1px solid #e2e8f0',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          fontSize: '0.875rem',
        },
      },
    },
  },
});

function App() {
  const [tab, setTab] = React.useState(0);
  return (
    <ThemeProvider theme={lightTheme}>
      <CssBaseline />
      <Container maxWidth="lg" sx={{ py: 4, minHeight: '100vh' }}>
        {/* Brand Header */}
        <Stack 
          direction="row" 
          alignItems="center" 
          spacing={2} 
          sx={{ 
            mb: 4, 
            pb: 3, 
            borderBottom: '2px solid',
            borderColor: 'divider'
          }}
        >
          {/* Reddit Logo SVG */}
          <Box sx={{ width: 48, height: 48 }}>
            <svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">
              <circle cx="128" cy="128" r="128" fill="#FF4500"/>
              <circle cx="169.5" cy="85.5" r="14.5" fill="white"/>
              <circle cx="96" cy="148" r="18" fill="white"/>
              <circle cx="102.5" cy="141.5" r="6.5" fill="black"/>
              <circle cx="160" cy="148" r="18" fill="white"/>
              <circle cx="166.5" cy="141.5" r="6.5" fill="black"/>
              <path d="M 128 32 C 128 32 139.6 32 150.8 37.6 C 162 43.2 169.2 54.4 169.2 67.2 L 169.2 96 L 195.2 96 C 208 96 219.2 104 224.8 115.2 C 230.4 126.4 228.8 139.2 220.8 148.8 C 212.8 158.4 200 163.2 187.2 160 C 179.2 184 155.2 201.6 128 201.6 C 100.8 201.6 76.8 184 68.8 160 C 56 163.2 43.2 158.4 35.2 148.8 C 27.2 139.2 25.6 126.4 31.2 115.2 C 36.8 104 48 96 60.8 96 L 86.8 96 L 86.8 67.2 C 86.8 54.4 94 43.2 105.2 37.6 C 116.4 32 128 32 128 32 Z" fill="white"/>
              <ellipse cx="128" cy="210" rx="72" ry="28" fill="white"/>
              <path d="M 90 190 Q 128 210 166 190" stroke="black" strokeWidth="3" fill="none"/>
            </svg>
          </Box>
          
          {/* Title and Subtitle */}
          <Box>
            <Typography 
              variant="h4" 
              component="h1" 
              sx={{ 
                fontWeight: 700,
                color: '#FF4500',
                letterSpacing: '-0.5px'
              }}
            >
              Reddit RAG
            </Typography>
            <Typography 
              variant="subtitle1" 
              sx={{ 
                color: 'text.secondary',
                fontWeight: 500,
                fontSize: '0.95rem'
              }}
            >
              Searching Reddit w/ Conversational AI
            </Typography>
          </Box>
        </Stack>

        <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', mb: 2 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label="Scraper" />
            <Tab label="Prompts Admin" />
          </Tabs>
        </Box>
        {tab === 0 && <RedditScraper />}
        {tab === 1 && <PromptsAdmin />}
      </Container>
    </ThemeProvider>
  );
}

export default App;
