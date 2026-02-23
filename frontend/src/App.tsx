import { useState, useEffect } from 'react';
import { Trophy, Calendar, MapPin, Search, ChevronRight, History, Activity } from 'lucide-react';
import './App.css';

const API_BASE = 'https://api.openf1.org/v1';

function App() {
  const [years] = useState([2023, 2024]);
  const [selectedYear, setSelectedYear] = useState(2024);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [selectedMeeting, setSelectedMeeting] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch all Grand Prix (Meetings) for the year
  useEffect(() => {
    async function fetchMeetings() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/meetings?year=${selectedYear}`);
        const data = await res.json();
        setMeetings(data);
        if (data.length > 0) setSelectedMeeting(data[0]);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchMeetings();
  }, [selectedYear]);

  // Fetch Sessions for the selected Meeting
  useEffect(() => {
    if (!selectedMeeting) return;
    async function fetchSessions() {
      try {
        const res = await fetch(`${API_BASE}/sessions?meeting_key=${selectedMeeting.meeting_key}`);
        const data = await res.json();
        setSessions(data);
        // Default to Race session if available
        const race = data.find((s: any) => s.session_name === 'Race') || data[data.length - 1];
        setSelectedSession(race);
      } catch (e) {
        console.error(e);
      }
    }
    fetchSessions();
  }, [selectedMeeting]);

  // Fetch Results (Positions) for the selected Session
  useEffect(() => {
    if (!selectedSession) return;
    async function fetchResults() {
      setLoading(true);
      try {
        // We use 'position' to get the final classified order
        const [posRes, driversRes] = await Promise.all([
          fetch(`${API_BASE}/position?session_key=${selectedSession.session_key}`),
          fetch(`${API_BASE}/drivers?session_key=${selectedSession.session_key}`)
        ]);
        
        const posData = await posRes.json();
        const driversData = await driversRes.json();

        const driverMap: any = {};
        driversData.forEach((d: any) => driverMap[d.driver_number] = d);

        // Get the latest position for each driver at the end of the session
        const latestPos: any = {};
        posData.forEach((p: any) => {
          if (!latestPos[p.driver_number] || new Date(p.date) > new Date(latestPos[p.driver_number].date)) {
            latestPos[p.driver_number] = p;
          }
        });

        const finalOrder = Object.values(latestPos)
          .sort((a: any, b: any) => a.position - b.position)
          .map((p: any) => ({
            ...p,
            driver: driverMap[p.driver_number]
          }));

        setResults(finalOrder);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchResults();
  }, [selectedSession]);

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo">
          <span className="open">OPEN</span><span className="f1">F1</span>
          <div className="subtitle">ARCHIVE</div>
        </div>
        
        <div className="filter-section">
          <label><Calendar size={14} /> SEASON</label>
          <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
            {years.map(y => <option key={y} value={y}>{y} Season</option>)}
          </select>
        </div>

        <nav className="archive-nav">
          <label><MapPin size={14} /> GRAND PRIX</label>
          <div className="scroll-list">
            {meetings.map(m => (
              <div 
                key={m.meeting_key} 
                className={`nav-item ${selectedMeeting?.meeting_key === m.meeting_key ? 'active' : ''}`}
                onClick={() => setSelectedMeeting(m)}
              >
                <span>{m.meeting_name}</span>
                <ChevronRight size={14} />
              </div>
            ))}
          </div>
        </nav>
      </aside>

      <main className="content">
        <header className="top-bar">
          <div className="meeting-header">
            {selectedMeeting && (
              <>
                <h1>{selectedMeeting.meeting_name}</h1>
                <p className="location">{selectedMeeting.location}, {selectedMeeting.country_name}</p>
              </>
            )}
          </div>
          <div className="session-selector">
            {sessions.map(s => (
              <button 
                key={s.session_key}
                className={selectedSession?.session_key === s.session_key ? 'active' : ''}
                onClick={() => setSelectedSession(s)}
              >
                {s.session_name}
              </button>
            ))}
          </div>
        </header>

        {loading ? (
          <div className="loader">RETRIVING ARCHIVES...</div>
        ) : (
          <div className="results-container card">
            <div className="card-header">
              <h2>{selectedSession?.session_name} RESULTS</h2>
              <div className="session-meta">
                <span>{new Date(selectedSession?.date_start).toLocaleDateString()}</span>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>POS</th>
                  <th>DRIVER</th>
                  <th>TEAM</th>
                  <th className="hide-mobile">LATEST DATE</th>
                </tr>
              </thead>
              <tbody>
                {results.map((res: any) => (
                  <tr key={res.driver_number}>
                    <td className="pos-cell">{res.position}</td>
                    <td className="driver-cell" style={{ borderLeft: `4px solid #${res.driver?.team_colour || '333'}` }}>
                      <span className="num">{res.driver_number}</span>
                      <strong>{res.driver?.full_name}</strong>
                    </td>
                    <td>{res.driver?.team_name}</td>
                    <td className="hide-mobile timestamp">{new Date(res.date).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {results.length === 0 && <div className="no-data">No historical data found for this session.</div>}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
