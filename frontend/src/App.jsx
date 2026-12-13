
import { useState, useEffect } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts'
import './App.css'

function App() {

  // Store machine sensor input values
  const [machine, setMachine] = useState({
    Type: 'M',
    air_temperature: 298.1,
    process_temperature: 308.6,
    rotational_speed: 1551,
    torque: 42.8,
    tool_wear: 120
  })
  // Track unique machine identity
  const [machineId, setMachineId] = useState('MACHINE-001')
  // Filter prediction history by machine
  const [selectedMachine, setSelectedMachine] = useState('All')
  // Load saved prediction history
  const [predictionHistory, setPredictionHistory] = useState(() => {
    try {
      const savedHistory = localStorage.getItem('predictionHistory')
      return savedHistory ? JSON.parse(savedHistory) : []
    } catch (error) {
      console.error('History loading error:', error)
      return []
    }
  })

  // Store latest prediction
  const [result, setResult] = useState(null)

  // Store SHAP explanation
  const [explanation, setExplanation] = useState(null)

  // Track prediction loading status
  const [isLoading, setIsLoading] = useState(false)

  // Track SHAP loading status
  const [isExplaining, setIsExplaining] = useState(false)

  // Store API errors
  const [errorMessage, setErrorMessage] = useState('')
  const [explanationError, setExplanationError] = useState('')
  // Smart Maintenance states
  const [maintenancePlan, setMaintenancePlan] = useState(null)
  const [isMaintenanceLoading, setIsMaintenanceLoading] = useState(false)
  const [maintenanceError, setMaintenanceError] = useState('')
  // Save prediction history automatically
  useEffect(() => {
    localStorage.setItem(
      'predictionHistory',
      JSON.stringify(predictionHistory)
    )
  }, [predictionHistory])

  // Prepare a consistent API payload
  const getMachinePayload = () => ({
    Type: machine.Type,
    air_temperature: Number(machine.air_temperature),
    process_temperature: Number(machine.process_temperature),
    rotational_speed: Number(machine.rotational_speed),
    torque: Number(machine.torque),
    tool_wear: Number(machine.tool_wear)
  })
  // Get unique machine IDs
  const machineIds = [
    ...new Set(
      predictionHistory
        .map((record) => record.machine_id)
        .filter(Boolean)
    )
  ]

  // Filter history by selected machine
  const filteredHistory =
    selectedMachine === 'All'
      ? predictionHistory
      : predictionHistory.filter(
        (record) => record.machine_id === selectedMachine
      )
  // Calculate dashboard analytics for the selected machine(s)
  const totalPredictions = filteredHistory.length

  const healthyMachines = filteredHistory.filter(
    (record) => record.health_status === 'Healthy'
  ).length

  const warningMachines = filteredHistory.filter(
    (record) => record.health_status === 'Warning'
  ).length

  const criticalMachines = filteredHistory.filter(
    (record) => record.health_status === 'Critical'
  ).length

  // Prepare chronological chart data for the selected machine(s)
  const healthChartData = filteredHistory
    .slice()
    .reverse()
    .map((record, index) => ({
      prediction: `#${index + 1}`,
      healthScore: Number(record.health_score),
      failureProbability: Number(record.failure_probability),
      date: record.timestamp
    }))
    .filter((record) =>
      Number.isFinite(record.healthScore) &&
      Number.isFinite(record.failureProbability)
    )

  // Handle sensor input changes
  const handleChange = (event) => {
    const { name, value } = event.target

    setMachine((previousMachine) => ({
      ...previousMachine,
      [name]: value
    }))

    // Clear an old explanation when sensor values change
    setExplanation(null)
    setExplanationError('')
  }

  // Generate machine prediction
  const handlePrediction = async (event) => {
    event.preventDefault()

    setIsLoading(true)
    setErrorMessage('')
    setExplanation(null)
    setExplanationError('')

    try {
      const response = await fetch(
        'https://intellimaint-l9ra.onrender.com/predict',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(getMachinePayload())
        }
      )

      if (!response.ok) {
        throw new Error(`Prediction request failed: ${response.status}`)
      }

      const data = await response.json()

      // Update latest prediction
      setResult(data)

      // Create history record
      const newRecord = {
        id: Date.now(),
        machine_id: machineId,
        timestamp: new Date().toLocaleString(),
        machine: { ...machine },
        ...data
      }

      // Save latest record
      setPredictionHistory((previousHistory) => [
        newRecord,
        ...previousHistory
      ])

    } catch (error) {
      console.error('Prediction error:', error)
      setErrorMessage(
        'Unable to connect to IntelliMaint backend. Check whether FastAPI is running.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  // Generate SHAP explanation for the current sensor readings
  const handleExplanation = async () => {
    setIsExplaining(true)
    setExplanationError('')
    setExplanation(null)

    try {
      const response = await fetch(
        'https://intellimaint-l9ra.onrender.com/explain',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(getMachinePayload())
        }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          errorData.detail || `Explanation request failed: ${response.status}`
        )
      }

      const data = await response.json()

      // Store SHAP explanation returned by FastAPI
      setExplanation(data)

    } catch (error) {
      console.error('SHAP explanation error:', error)
      setExplanationError(
        error.message || 'Unable to generate SHAP explanation.'
      )
    } finally {
      setIsExplaining(false)
    }
  }
  // Generate Smart Maintenance Recommendations
  const handleMaintenance = async () => {
    setIsMaintenanceLoading(true)
    setMaintenanceError('')
    setMaintenancePlan(null)

    try {
      const response = await fetch(
        'https://intellimaint-l9ra.onrender.com/maintenance/recommendation',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(getMachinePayload())
        }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          errorData.detail || `Maintenance request failed: ${response.status}`
        )
      }

      const data = await response.json()
      setMaintenancePlan(data)

    } catch (error) {
      console.error('Maintenance API error:', error)
      setMaintenanceError(
        error.message || 'Unable to generate maintenance recommendations.'
      )
    } finally {
      setIsMaintenanceLoading(false)
    }
  }

  // Calculate the maximum absolute SHAP value for bar scaling
  const shapFeatures = explanation?.top_features || []

  const maxShapValue = Math.max(
    ...shapFeatures.map((item) => Math.abs(item.shap_value)),
    0.000001
  )

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>IntelliMaint</h2>
        <p className="sidebar-subtitle">Predictive Intelligence</p>

        <nav>
          <a className="active" href="#dashboard">Dashboard</a>
          <a href="#prediction">Failure Prediction</a>
          <a href="#health">Machine Health</a>
          <a href="#analytics">Health Analytics</a>
          <a href="#explainability">Explainable AI</a>
          <a href="#history">Prediction History</a>
          <a href="#maintenance">Maintenance</a>
        </nav>

        <div className="sidebar-footer">
          AI-Powered Monitoring
        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="main-content" id="dashboard">

        {/* Header */}
        <header className="topbar">
          <div>
            <h1>Machine Health Dashboard</h1>
            <p>Monitor machine performance and predict failures.</p>
          </div>
          <span className="system-status">System Online</span>
        </header>

        {/* Analytics Cards */}
        <section className="stats-grid">

          <div className="stat-card">
            <p>Total Predictions</p>
            <h2>{totalPredictions}</h2>
            <span>Machines analyzed</span>
          </div>

          <div className="stat-card">
            <p>Healthy Machines</p>
            <h2>{healthyMachines}</h2>
            <span>Normal machine condition</span>
          </div>

          <div className="stat-card">
            <p>Warning Machines</p>
            <h2>{warningMachines}</h2>
            <span>Require attention</span>
          </div>

          <div className="stat-card">
            <p>Critical Machines</p>
            <h2>{criticalMachines}</h2>
            <span>Require immediate review</span>
          </div>

        </section>

        {/* Analytics Charts */}
        <section className="charts-grid" id="analytics">
          {/* Health Score Trend Chart */}
          <section className="panel health-chart-panel">
            <h2>Machine Health Score Trend</h2>
            <p>Historical health score across machine predictions.</p>

            {healthChartData.length > 0 ? (
              <div className="health-chart">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={healthChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#344258" />
                    <XAxis dataKey="prediction" stroke="#94a3b8" />
                    <YAxis
                      domain={[0, 100]}
                      stroke="#94a3b8"
                      tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#172235',
                        border: '1px solid #344258',
                        borderRadius: '8px',
                        color: '#ffffff'
                      }}
                      formatter={(value) => [`${value}%`, 'Health Score']}
                      labelFormatter={(label, payload) =>
                        payload?.[0]?.payload?.date
                          ? `${label} | ${payload[0].payload.date}`
                          : label
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="healthScore"
                      stroke="#22c55e"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p>No health trend available. Generate a prediction first.</p>
            )}
          </section>

          {/* Failure Probability Trend Chart */}
          <section className="panel health-chart-panel">
            <h2>Failure Probability Trend</h2>
            <p>Historical machine failure probability across predictions.</p>

            {healthChartData.length > 0 ? (
              <div className="health-chart">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={healthChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#344258" />

                    <XAxis
                      dataKey="prediction"
                      stroke="#94a3b8"
                    />

                    <YAxis
                      domain={[0, 100]}
                      stroke="#94a3b8"
                      tickFormatter={(value) => `${value}%`}
                    />

                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#172235',
                        border: '1px solid #344258',
                        borderRadius: '8px',
                        color: '#ffffff'
                      }}
                      formatter={(value) => [
                        `${value}%`,
                        'Failure Probability'
                      ]}
                      labelFormatter={(label, payload) =>
                        payload?.[0]?.payload?.date
                          ? `${label} | ${payload[0].payload.date}`
                          : label
                      }
                    />

                    <Line
                      type="monotone"
                      dataKey="failureProbability"
                      stroke="#ef4444"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p>No failure trend available. Generate a prediction first.</p>
            )}
          </section>
        </section>

        {/* Sensor Input and Prediction Results */}
        <section className="content-grid">

          <div className="panel" id="prediction">
            <h2>Machine Sensor Parameters</h2>
            <p>Enter machine readings to generate a prediction.</p>

            <form onSubmit={handlePrediction}>
              <label>Machine ID</label>
              <input
                type="text"
                value={machineId}
                onChange={(event) => setMachineId(event.target.value)}
                placeholder="Enter Machine ID"
                required
              />

              <label>Machine Type</label>
              <select
                name="Type"
                value={machine.Type}
                onChange={handleChange}
              >
                <option value="L">Low (L)</option>
                <option value="M">Medium (M)</option>
                <option value="H">High (H)</option>
              </select>

              <label>Air Temperature (K)</label>
              <input
                type="number"
                name="air_temperature"
                value={machine.air_temperature}
                onChange={handleChange}
                step="any"
                required
              />

              <label>Process Temperature (K)</label>
              <input
                type="number"
                name="process_temperature"
                value={machine.process_temperature}
                onChange={handleChange}
                step="any"
                required
              />

              <label>Rotational Speed (rpm)</label>
              <input
                type="number"
                name="rotational_speed"
                value={machine.rotational_speed}
                onChange={handleChange}
                required
              />

              <label>Torque (Nm)</label>
              <input
                type="number"
                name="torque"
                value={machine.torque}
                onChange={handleChange}
                step="any"
                required
              />

              <label>Tool Wear (min)</label>
              <input
                type="number"
                name="tool_wear"
                value={machine.tool_wear}
                onChange={handleChange}
                required
              />

              <button type="submit" disabled={isLoading}>
                {isLoading
                  ? 'Analyzing Machine Data...'
                  : 'Generate Prediction'}
              </button>

            </form>

            {errorMessage && (
              <p style={{ color: '#ef4444', marginTop: '12px' }}>
                {errorMessage}
              </p>
            )}
          </div>

          {/* Prediction Result */}
          <div className="panel" id="health">
            <h2>Prediction Results</h2>
            <p>AI-generated machine health insights.</p>

            {result ? (
              <div>
                <h3>{result.health_status}</h3>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    margin: '25px 0',
                  }}
                >
                  <div
                    style={{
                      width: '165px',
                      height: '165px',
                      borderRadius: '50%',
                      background: `conic-gradient(
        ${result.health_status === 'Healthy'
                          ? '#22c55e'
                          : result.health_status === 'Warning'
                            ? '#f59e0b'
                            : '#ef4444'}
        ${Math.min(100, Math.max(0, Number(result.health_score) || 0)) * 3.6}deg,
        #263449 0deg
      )`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 25px rgba(56, 189, 248, 0.12)'
                    }}
                  >
                    <div
                      style={{
                        width: '135px',
                        height: '135px',
                        borderRadius: '50%',
                        background: '#151f30',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px'
                      }}
                    >
                      <span style={{
                        fontSize: '29px',
                        fontWeight: '750',
                        color: '#38bdf8'
                      }}>
                        {result.health_score}%
                      </span>

                      <span style={{
                        fontSize: '12px',
                        color: '#94a3b8'
                      }}>
                        Health Score
                      </span>
                    </div>
                  </div>
                </div>

                <p>Health Score: {result.health_score}%</p>
                <p>Failure Probability: {result.failure_probability}%</p>

                {(() => {
                  const risk = Math.min(
                    100,
                    Math.max(0, Number(result.failure_probability) || 0)
                  )

                  const riskColor =
                    risk >= 60 ? '#ef4444' :
                      risk >= 30 ? '#f59e0b' :
                        '#22c55e'

                  const riskLabel =
                    risk >= 60 ? 'High Risk' :
                      risk >= 30 ? 'Medium Risk' :
                        'Low Risk'

                  return (
                    <div style={{ margin: '20px 0', textAlign: 'left' }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '9px',
                        fontSize: '13px'
                      }}>
                        <strong>Failure Risk Level</strong>
                        <strong style={{ color: riskColor }}>{riskLabel}</strong>
                      </div>

                      <div style={{
                        width: '100%',
                        height: '11px',
                        background: '#263449',
                        borderRadius: '20px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          width: `${risk}%`,
                          height: '100%',
                          background: riskColor,
                          borderRadius: '20px',
                          transition: 'width 0.5s ease'
                        }} />
                      </div>
                    </div>
                  )
                })()}

                <p>Anomaly Score: {result.anomaly_score}%</p>

                <p>
                  Failure Prediction:
                  <strong
                    style={{
                      color: result.failure_prediction === 1
                        ? '#ef4444'
                        : '#22c55e'
                    }}
                  >
                    {result.failure_prediction === 1
                      ? ' YES - Failure Risk'
                      : ' NO - No Failure Predicted'}
                  </strong>
                </p>

                <p>Hybrid Risk: {result.hybrid_risk}%</p>
                <p>{result.maintenance_recommendation}</p>

                {/* Explain Prediction Button */}
                <button
                  type="button"
                  onClick={handleExplanation}
                  disabled={isExplaining}
                  style={{
                    marginTop: '16px',
                    width: '100%',
                    padding: '12px',
                    background: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: isExplaining ? 'wait' : 'pointer'
                  }}
                >
                  {isExplaining
                    ? 'Generating SHAP Explanation...'
                    : 'Explain Prediction with SHAP'}
                </button>
              </div>
            ) : (
              <div className="empty-state">
                <h3>Awaiting Machine Data</h3>
                <p>Enter sensor parameters to view machine health insights.</p>
              </div>
            )}
          </div>

        </section>

        {/* Explainable AI / SHAP Section */}
        <section
          className="panel"
          id="explainability"
          style={{ marginTop: '24px' }}
        >
          <h2>Explainable AI - SHAP Analysis</h2>
          <p>
            Understand how individual sensor features influence the
            model's failure prediction.
          </p>

          {!explanation && !isExplaining && (
            <div className="empty-state">
              <h3>SHAP Explanation Not Generated</h3>
              <p>
                Generate a machine prediction and click
                "Explain Prediction with SHAP" to view feature contributions.
              </p>
            </div>
          )}

          {isExplaining && (
            <p style={{ color: '#60a5fa', marginTop: '20px' }}>
              Calculating feature contributions using SHAP...
            </p>
          )}

          {explanationError && (
            <p style={{ color: '#ef4444', marginTop: '16px' }}>
              {explanationError}
            </p>
          )}

          {explanation && (
            <div style={{ marginTop: '24px' }}>

              {/* SHAP Summary */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '16px',
                  marginBottom: '24px'
                }}
              >
                <div className="stat-card">
                  <p>Failure Probability</p>
                  <h2>{explanation.failure_probability}%</h2>
                  <span>From the classification model</span>
                </div>

                <div className="stat-card">
                  <p>Features Analyzed</p>
                  <h2>{explanation.all_features?.length || 0}</h2>
                  <span>Transformed model features</span>
                </div>

                <div className="stat-card">
                  <p>Top Contributors</p>
                  <h2>{explanation.top_features?.length || 0}</h2>
                  <span>Highest absolute SHAP values</span>
                </div>
              </div>

              <h3 style={{ marginBottom: '8px' }}>
                Top Feature Contributions
              </h3>

              <p style={{ marginBottom: '20px', color: '#94a3b8' }}>
                Bars are scaled relative to the largest absolute SHAP value.
                Negative values decrease the model's failure-class output;
                positive values increase it.
              </p>

              {/* SHAP Feature Contribution Bars */}
              {shapFeatures.map((item, index) => {
                const value = Number(item.shap_value)
                const isPositive = value > 0
                const barWidth =
                  (Math.abs(value) / maxShapValue) * 100

                const featureName = item.feature
                  .replace('num__', '')
                  .replace('cat__', '')

                return (
                  <div
                    key={`${item.feature}-${index}`}
                    style={{
                      marginBottom: '22px',
                      padding: '14px',
                      background: '#172235',
                      borderRadius: '10px',
                      border: '1px solid #344258'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                        marginBottom: '10px'
                      }}
                    >
                      <strong style={{ color: '#e2e8f0' }}>
                        {featureName}
                      </strong>

                      <strong
                        style={{
                          color: isPositive ? '#ef4444' : '#22c55e'
                        }}
                      >
                        {value > 0 ? '+' : ''}{value.toFixed(6)}
                      </strong>
                    </div>

                    <div
                      style={{
                        height: '12px',
                        background: '#334155',
                        borderRadius: '20px',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${barWidth}%`,
                          height: '100%',
                          background: isPositive ? '#ef4444' : '#22c55e',
                          borderRadius: '20px',
                          transition: 'width 0.5s ease'
                        }}
                      />
                    </div>

                    <p
                      style={{
                        marginTop: '8px',
                        fontSize: '13px',
                        color: isPositive ? '#fca5a5' : '#86efac'
                      }}
                    >
                      {item.direction}
                    </p>
                  </div>
                )
              })}

              {/* SHAP Interpretation */}
              <div
                style={{
                  marginTop: '24px',
                  padding: '18px',
                  background: '#172235',
                  border: '1px solid #344258',
                  borderRadius: '10px'
                }}
              >
                <h3>How to interpret this explanation?</h3>

                <p style={{ marginTop: '10px', color: '#86efac' }}>
                  <strong>Green:</strong> Feature contribution decreases
                  the model's failure-class output.
                </p>

                <p style={{ marginTop: '8px', color: '#fca5a5' }}>
                  <strong>Red:</strong> Feature contribution increases
                  the model's failure-class output.
                </p>

                <p style={{ marginTop: '12px', color: '#94a3b8' }}>
                  These SHAP values explain the model's output for this
                  particular sensor input. They do not establish
                  real-world causation.
                </p>
              </div>

            </div>
          )}
        </section>

        {/* Smart Maintenance Recommendation Section */}
        <section
          className="panel"
          id="maintenance"
          style={{ marginTop: '24px' }}
        >
          <h2>Smart Maintenance Recommendations</h2>

          <p>
            Generate AI-assisted maintenance priorities and
            actionable recommendations using machine health insights.
          </p>

          <button
            type="button"
            onClick={handleMaintenance}
            disabled={isMaintenanceLoading}
            style={{
              marginTop: '16px',
              width: '100%',
              padding: '13px',
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: isMaintenanceLoading ? 'wait' : 'pointer'
            }}
          >
            {isMaintenanceLoading
              ? 'Generating Maintenance Plan...'
              : 'Generate Maintenance Plan'}
          </button>

          {/* Maintenance API Error */}
          {maintenanceError && (
            <p style={{ color: '#ef4444', marginTop: '16px' }}>
              {maintenanceError}
            </p>
          )}

          {/* Maintenance Results */}
          {maintenancePlan && (
            <div style={{ marginTop: '24px' }}>

              {/* Machine Health Summary */}
              <h3 style={{ marginBottom: '16px' }}>
                Machine Health Summary
              </h3>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '16px',
                  marginBottom: '24px'
                }}
              >
                <div className="stat-card">
                  <p>Health Status</p>
                  <h2>
                    {maintenancePlan.machine_health?.health_status || 'N/A'}
                  </h2>
                  <span>Current machine condition</span>
                </div>

                <div className="stat-card">
                  <p>Health Score</p>
                  <h2>
                    {maintenancePlan.machine_health?.health_score ?? 'N/A'}%
                  </h2>
                  <span>Estimated machine health</span>
                </div>

                <div className="stat-card">
                  <p>Failure Probability</p>
                  <h2>
                    {maintenancePlan.machine_health?.failure_probability ?? 'N/A'}%
                  </h2>
                  <span>Model-estimated failure risk</span>
                </div>

                <div className="stat-card">
                  <p>Maintenance Priority</p>
                  <h2>
                    {maintenancePlan.maintenance?.maintenance_priority || 'N/A'}
                  </h2>
                  <span>Suggested priority level</span>
                </div>
              </div>

              {/* Maintenance Plan */}
              <div
                style={{
                  padding: '20px',
                  background: '#172235',
                  border: '1px solid #344258',
                  borderRadius: '10px',
                  marginBottom: '20px'
                }}
              >
                <h3>Maintenance Plan</h3>

                <p style={{ marginTop: '12px' }}>
                  <strong>Suggested Review: </strong>
                  {maintenancePlan.maintenance?.suggested_review || 'N/A'}
                </p>

                <p style={{ marginTop: '12px' }}>
                  <strong>Priority: </strong>
                  {maintenancePlan.maintenance?.maintenance_priority || 'N/A'}
                </p>
              </div>

              {/* Recommended Actions */}
              <div
                style={{
                  padding: '20px',
                  background: '#172235',
                  border: '1px solid #344258',
                  borderRadius: '10px'
                }}
              >
                <h3>Recommended Actions</h3>

                {maintenancePlan.maintenance?.recommended_actions?.length > 0 ? (
                  <ul style={{ paddingLeft: '22px', marginTop: '16px' }}>
                    {maintenancePlan.maintenance.recommended_actions.map(
                      (action, index) => (
                        <li
                          key={index}
                          style={{
                            marginBottom: '12px',
                            color: '#e2e8f0',
                            lineHeight: '1.6'
                          }}
                        >
                          {action}
                        </li>
                      )
                    )}
                  </ul>
                ) : (
                  <p style={{ marginTop: '12px' }}>
                    No maintenance actions available.
                  </p>
                )}

                <p
                  style={{
                    marginTop: '18px',
                    color: '#94a3b8',
                    fontSize: '13px',
                    lineHeight: '1.6'
                  }}
                >
                  {maintenancePlan.maintenance?.explanation || ''}
                </p>
              </div>

            </div>
          )}

          {!maintenancePlan && !maintenanceError && (
            <div className="empty-state" style={{ marginTop: '20px' }}>
              <h3>Maintenance Plan Not Generated</h3>
              <p>
                Click the button above to generate maintenance
                recommendations for the current sensor readings.
              </p>
            </div>
          )}

        </section>

        {/* Prediction History */}
        <section className="panel" id="history">
          <h2>Prediction History</h2>
          <p>Previously analyzed machine records.</p>
          <div style={{ margin: '16px 0' }}>
            <label>Filter by Machine ID</label>
            <select
              value={selectedMachine}
              onChange={(event) => setSelectedMachine(event.target.value)}
            >
              <option value="All">All Machines</option>

              {machineIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </div>

          {filteredHistory.length > 0 ? (
            <div className="history-table-wrapper">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Machine ID</th>
                    <th>Machine</th>
                    <th>Health Score</th>
                    <th>Failure Probability</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredHistory.map((record) => (
                    <tr key={record.id}>
                      <td>{record.timestamp}</td>
                      <td>{record.machine_id || 'N/A'}</td>
                      <td>{record.machine.Type}</td>
                      <td>{record.health_score}%</td>
                      <td>{record.failure_probability}%</td>
                      <td>
                        <span
                          className={`status-badge ${record.health_status.toLowerCase()}`}
                        >
                          {record.health_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No prediction history available yet.</p>
          )}
        </section>

        {/* Footer */}
        <footer>
          IntelliMaint | Explainable AI-Powered Predictive Maintenance
        </footer>

      </main>
    </div>
  )
}

export default App
