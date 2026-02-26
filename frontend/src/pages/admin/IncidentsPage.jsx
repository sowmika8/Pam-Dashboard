import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { Bar, Line } from 'react-chartjs-2';

const IncidentsPage = () => {
  const [showAlertBanner, setShowAlertBanner] = useState(true);

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Incident Data - exact values from prompt
  const incidentMetrics = {
    opened: 120,
    resolved: 71,
    unresolved: 1560,
    threshold: 1400
  };

  const incidentOpenedResolved = {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    opened: [112,23,21,133,130,124,155,94,20,10,120,89],
    resolved: [32,9,14,39,42,46,66,42,9,13,71,50]
  };

  const unresolvedRunningTotal = {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    values: [1042,1056,1063,1157,1245,1323,1412,1464,1475,1472,1521,1560]
  };

  const interactionsPerWeek = {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    values: [270,166,137,282,280,325,369,242,175,128,333,241]
  };

  // Password Reset Data - exact values from prompt
  const passwordResetMetrics = {
    thisWeek: 70,
    allTime: 5769
  };

  const passwordResetStacked = {
    labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7','Wk8','Wk9','Wk10','Wk11','Wk12'],
    wellsky: [19,22,14,17,14,32,34,28,15,18,30,15],
    wellskyRehab: [1,0,0,1,1,0,2,0,0,0,6,0],
    adResets: [52,45,36,66,54,64,38,48,37,26,72,55],
    tigerConnect: [1,0,0,1,0,0,0,0,0,1,1,0],
    other: [0,0,0,0,0,0,0,0,0,0,0,0],
    runningTotal: [4976,5043,5093,5178,5247,5343,5417,5493,5545,5590,5699,5769]
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Incident Tracking & Password Resets</h1>
        <button className="px-4 py-2 bg-[#1E3A5F] text-white rounded-lg text-sm hover:bg-[#152B47] flex items-center space-x-2">
          <Download className="w-4 h-4" />
          <span>Export All Data</span>
        </button>
      </div>

      {/* PANEL A: INCIDENT TRACKING */}
      <div className="bg-white rounded-xl shadow-sm p-6 border-l-8 border-l-[#166534]">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Incident Tracking</h2>

        {/* KPI Summary Row */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Incidents Opened</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{incidentMetrics.opened}</p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-gray-600">Incidents Resolved</p>
            <p className="text-3xl font-bold text-green-600 mt-1">{incidentMetrics.resolved}</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <p className="text-sm text-gray-600">Incidents Unresolved</p>
            <p className="text-3xl font-bold text-red-600 mt-1">{incidentMetrics.unresolved}</p>
          </div>
        </div>

        {/* Alert Banner */}
        {showAlertBanner && incidentMetrics.unresolved > incidentMetrics.threshold && (
          <div className="bg-amber-100 text-amber-800 px-4 py-3 rounded-lg mb-6 flex items-center justify-between">
            <span className="text-sm font-medium">
              Unresolved incidents exceed threshold of {incidentMetrics.threshold.toLocaleString()}
            </span>
            <button onClick={() => setShowAlertBanner(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Chart 1: Opened vs Resolved */}
          <div>
            <h4 className="text-sm font-semibold text-gray-900 mb-3">Opened vs Resolved</h4>
            <Bar
              data={{
                labels: incidentOpenedResolved.labels,
                datasets: [
                  { label: 'Opened', data: incidentOpenedResolved.opened, backgroundColor: '#1E3A5F' },
                  { label: 'Resolved', data: incidentOpenedResolved.resolved, backgroundColor: '#166534' }
                ]
              }}
              options={{
                responsive: true,
                plugins: { legend: { position: 'top' } },
                scales: { 
                  x: { grid: { color: '#E8EDF2' } },
                  y: { grid: { color: '#E8EDF2' } }
                }
              }}
            />
          </div>

          {/* Chart 2: Unresolved Running Total */}
          <div>
            <h4 className="text-sm font-semibold text-gray-900 mb-3">Unresolved Running Total</h4>
            <Line
              data={{
                labels: unresolvedRunningTotal.labels,
                datasets: [
                  { 
                    label: 'Unresolved', 
                    data: unresolvedRunningTotal.values, 
                    borderColor: '#B91C1C',
                    backgroundColor: 'rgba(185, 28, 28, 0.1)',
                    fill: true,
                    tension: 0.4
                  }
                ]
              }}
              options={{
                responsive: true,
                plugins: { 
                  legend: { position: 'top' },
                  annotation: {
                    annotations: {
                      threshold: {
                        type: 'line',
                        yMin: 1400,
                        yMax: 1400,
                        borderColor: '#DC2626',
                        borderWidth: 2,
                        borderDash: [5, 5],
                        label: {
                          content: 'Alert: 1,400',
                          enabled: true,
                          position: 'end'
                        }
                      }
                    }
                  }
                },
                scales: { 
                  x: { grid: { color: '#E8EDF2' } },
                  y: { grid: { color: '#E8EDF2' } }
                }
              }}
            />
          </div>
        </div>

        {/* Chart 3: Interactions per Week (FULL WIDTH) */}
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-3">Interactions per Week</h4>
          <Bar
            data={{
              labels: interactionsPerWeek.labels,
              datasets: [
                { 
                  label: 'Interactions', 
                  data: interactionsPerWeek.values, 
                  backgroundColor: '#0E7490'
                }
              ]
            }}
            options={{
              responsive: true,
              plugins: { legend: { display: false } },
              scales: { 
                x: { grid: { color: '#E8EDF2' } },
                y: { grid: { color: '#E8EDF2' } }
              }
            }}
          />
        </div>
      </div>

      {/* PANEL B: PASSWORD RESET BREAKDOWN */}
      <div className="bg-white rounded-xl shadow-sm p-6 border-l-8 border-l-[#166534]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Password Reset Breakdown</h2>
          <button className="px-4 py-2 bg-[#1E3A5F] text-white rounded-lg text-sm hover:bg-[#152B47] flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>

        {/* KPI Summary Row */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600">Total Requests This Week</p>
            <p className="text-3xl font-bold text-blue-600 mt-1">{passwordResetMetrics.thisWeek}</p>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <p className="text-sm text-gray-600">Running Total All Time</p>
            <p className="text-3xl font-bold text-purple-600 mt-1">{passwordResetMetrics.allTime.toLocaleString()}</p>
          </div>
        </div>

        {/* Stacked Bar Chart with Running Total Line */}
        <Bar
          data={{
            labels: passwordResetStacked.labels,
            datasets: [
              { label: 'WellSky', data: passwordResetStacked.wellsky, backgroundColor: '#1E3A5F', stack: 'stack1' },
              { label: 'WellSky Rehab', data: passwordResetStacked.wellskyRehab, backgroundColor: '#4472C4', stack: 'stack1' },
              { label: 'AD Resets', data: passwordResetStacked.adResets, backgroundColor: '#E8732A', stack: 'stack1' },
              { label: 'TigerConnect', data: passwordResetStacked.tigerConnect, backgroundColor: '#1A5C2A', stack: 'stack1' },
              { label: 'Other', data: passwordResetStacked.other, backgroundColor: '#9CA3AF', stack: 'stack1' },
              { 
                label: 'Running Total', 
                data: passwordResetStacked.runningTotal, 
                type: 'line',
                borderColor: '#7B2D8B',
                backgroundColor: 'transparent',
                borderWidth: 2,
                yAxisID: 'y1',
                datalabels: {
                  display: (context) => context.dataIndex === context.dataset.data.length - 1,
                  align: 'top',
                  color: '#7B2D8B'
                }
              }
            ]
          }}
          options={{
            responsive: true,
            plugins: { 
              legend: { 
                position: 'bottom',
                labels: { padding: 15, usePointStyle: true }
              }
            },
            scales: {
              y: { 
                type: 'linear', 
                position: 'left',
                stacked: true,
                title: { display: true, text: 'Weekly Requests' },
                grid: { color: '#E8EDF2' }
              },
              y1: { 
                type: 'linear', 
                position: 'right',
                title: { display: true, text: 'Running Total' },
                grid: { drawOnChartArea: false }
              },
              x: {
                stacked: true,
                grid: { color: '#E8EDF2' }
              }
            }
          }}
        />
        <div className="mt-2 text-right text-xs text-gray-500">
          <span className="font-semibold">Running Total:</span> 5,769
        </div>
      </div>
    </div>
  );
};

export default IncidentsPage;
