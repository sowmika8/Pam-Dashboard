/**
 * Renders the 4 report charts for capture (e.g. email). Same data/options as Manager ReportsPage.
 * Parent passes refs so it can call canvas.toDataURL('image/png') after render.
 */
import React, { useMemo } from 'react';
import { Bar, Chart } from 'react-chartjs-2';
import '@/chartConfig';
import { timeStringToSeconds } from '@/utils/reportDataUtils';

const num = (v) => (typeof v === 'number' && !isNaN(v) ? v : Number(v) || 0);

function formatTimeForChart(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

const CHART_HEIGHT = 320;

export default function ReportChartsForEmail({ dataRows, chartRefs }) {
  const hasReportData = dataRows && dataRows.length > 0;

  const chart1Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', borderWidth: 0 }] };
    return {
      labels: dataRows.map((row) => row.date || ''),
      datasets: [
        { label: 'RTS Calls Received', data: dataRows.map((row) => num(row.calls_received)), backgroundColor: '#1E3A5F', borderWidth: 0 },
        { label: 'RTS Calls Handled', data: dataRows.map((row) => num(row.calls_handled)), backgroundColor: '#FF9800', borderWidth: 0 },
        { label: 'AIROS Calls Received', data: dataRows.map((row) => num(row.airos)), backgroundColor: '#166534', borderWidth: 0 }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart1DataMax = useMemo(() => {
    if (!hasReportData || !dataRows.length) return 0;
    let max = 0;
    dataRows.forEach((row) => {
      max = Math.max(max, num(row.calls_received), num(row.calls_handled), num(row.airos));
    });
    return max;
  }, [dataRows, hasReportData]);

  const chart1Options = useMemo(() => {
    const step = chart1DataMax <= 20 ? 1 : Math.max(1, Math.ceil(chart1DataMax / 10));
    const yMax = chart1DataMax <= 20 ? Math.ceil(chart1DataMax) + 0.5 : undefined;
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          stacked: false,
          grid: { color: '#E8EDF2', display: true },
          ticks: { maxRotation: 45, minRotation: 45, font: { size: 11 } },
          barPercentage: 0.5,
          categoryPercentage: 0.7
        },
        y: {
          stacked: false,
          beginAtZero: true,
          ...(yMax != null && { max: yMax }),
          grid: { color: '#E8EDF2' },
          ticks: { stepSize: step, callback: (v) => String(Math.round(Number(v))) }
        }
      },
      plugins: { legend: { position: 'top' }, tooltip: { enabled: false } }
    };
  }, [chart1DataMax]);

  const chart2Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb' }] };
    return {
      labels: dataRows.map((row) => row.date || ''),
      datasets: [
        { label: 'Avg Handle Time', data: dataRows.map((row) => timeStringToSeconds(row.avg_handle_time)), backgroundColor: '#1E3A5F' },
        { label: 'Avg Answer Time', data: dataRows.map((row) => timeStringToSeconds(row.avg_answer_time)), backgroundColor: '#FF9800' }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart2Options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: { grid: { color: '#E8EDF2' }, ticks: { maxRotation: 45, minRotation: 45, font: { size: 11 } } },
        y: { beginAtZero: true, grid: { color: '#E8EDF2' }, ticks: { callback: (v) => formatTimeForChart(v), font: { size: 11 } } }
      },
      plugins: { legend: { position: 'bottom' }, tooltip: { enabled: false } }
    }),
    []
  );

  const chart3Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', yAxisID: 'y1' }] };
    return {
      labels: dataRows.map((row) => row.date || ''),
      datasets: [
        { label: 'Abandoned Calls', data: dataRows.map((row) => num(row.abandoned_calls)), backgroundColor: '#FF9800', yAxisID: 'y1' },
        {
          label: 'Abandoned Rate',
          data: dataRows.map((row) => num(row.abandoned_rate)),
          type: 'line',
          borderColor: '#1E3A5F',
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#1E3A5F',
          yAxisID: 'y'
        }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart3Options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        y: {
          type: 'linear',
          position: 'left',
          title: { display: true, text: 'Abandoned Rate (%)' },
          min: 0,
          max: 60,
          ticks: { callback: (v) => v + '%', stepSize: 10 },
          grid: { color: '#E8EDF2' }
        },
        y1: {
          type: 'linear',
          position: 'right',
          title: { display: true, text: 'Abandoned Calls' },
          beginAtZero: true,
          grid: { drawOnChartArea: false }
        },
        x: { grid: { color: '#E8EDF2' }, ticks: { maxRotation: 45, minRotation: 45 } }
      },
      plugins: { legend: { position: 'bottom' }, tooltip: { enabled: false } }
    }),
    []
  );

  const chart4Data = useMemo(() => {
    if (!hasReportData)
      return { labels: ['—'], datasets: [{ label: 'No data', data: [0], backgroundColor: '#e5e7eb', stack: 'stack1' }] };
    return {
      labels: dataRows.map((row) => row.date || ''),
      datasets: [
        { label: 'Password Reset Queue', data: dataRows.map((row) => num(row.password_reset)), backgroundColor: '#FF9800', stack: 'stack1', yAxisID: 'y' },
        { label: 'Standard Queue', data: dataRows.map((row) => num(row.standard)), backgroundColor: '#166534', stack: 'stack1', yAxisID: 'y' },
        {
          label: 'RTS Calls Received',
          data: dataRows.map((row) => num(row.calls_received)),
          type: 'line',
          borderColor: '#1E3A5F',
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#1E3A5F',
          yAxisID: 'y1'
        }
      ]
    };
  }, [dataRows, hasReportData]);

  const chart4Options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        y: {
          type: 'linear',
          position: 'left',
          stacked: true,
          title: { display: true, text: 'Queue Calls' },
          beginAtZero: true,
          grid: { color: '#E8EDF2' },
          ticks: { callback: (v) => Number(v).toLocaleString(), stepSize: 50 }
        },
        y1: {
          type: 'linear',
          position: 'right',
          title: { display: true, text: 'Total RTS' },
          beginAtZero: true,
          grid: { drawOnChartArea: false },
          ticks: { callback: (v) => Number(v).toLocaleString(), stepSize: 100 }
        },
        x: { stacked: true, grid: { color: '#E8EDF2' }, ticks: { maxRotation: 45, minRotation: 45 } }
      },
      plugins: { legend: { position: 'bottom' }, tooltip: { enabled: false } }
    }),
    []
  );

  if (!chartRefs) return null;

  return (
    <div style={{ position: 'absolute', left: '-9999px', top: 0, width: 700, overflow: 'hidden' }} aria-hidden="true">
      <div style={{ height: CHART_HEIGHT, width: '100%' }}>
        <Bar ref={chartRefs.chart1Ref} data={chart1Data} options={chart1Options} />
      </div>
      <div style={{ height: CHART_HEIGHT, width: '100%' }}>
        <Bar ref={chartRefs.chart2Ref} data={chart2Data} options={chart2Options} />
      </div>
      <div style={{ height: CHART_HEIGHT, width: '100%' }}>
        <Chart type="bar" ref={chartRefs.chart3Ref} data={chart3Data} options={chart3Options} />
      </div>
      <div style={{ height: CHART_HEIGHT, width: '100%' }}>
        <Chart type="bar" ref={chartRefs.chart4Ref} data={chart4Data} options={chart4Options} />
      </div>
    </div>
  );
}
