package com.ice.ui;

import com.ice.config.Config;
import com.ice.services.AuthService;
import com.ice.utils.HttpUtil;
import org.json.JSONArray;
import org.json.JSONObject;

import javax.swing.*;
import javax.swing.table.DefaultTableModel;
import javax.swing.table.DefaultTableCellRenderer;
import java.awt.*;
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.util.HashMap;
import java.util.Map;
import java.util.ArrayList;
import java.util.List;

public class AttendancePanel extends JPanel {
    private JComboBox<String> batchCombo;
    private JTextField dateField;
    private JTable attendanceTable;
    private DefaultTableModel tableModel;
    private JButton markButton, viewHistoryButton, reportButton, loadStudentsButton;
    private Map<String, Integer> batchMap = new HashMap<>();
    private List<Integer> studentIds = new ArrayList<>();

    public AttendancePanel() {
        setLayout(new BorderLayout());
        setBackground(Color.WHITE);
        initComponents();
        loadBatches();
    }

    private void initComponents() {
        // Header Panel
        JPanel headerPanel = new JPanel(new BorderLayout());
        headerPanel.setBackground(Color.WHITE);
        headerPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 10, 20));

        JLabel titleLabel = new JLabel("Attendance Management");
        titleLabel.setFont(new Font("Arial", Font.BOLD, 24));
        headerPanel.add(titleLabel, BorderLayout.WEST);

        // Controls Panel
        JPanel controlsPanel = new JPanel(new FlowLayout(FlowLayout.LEFT));
        controlsPanel.setBackground(Color.WHITE);
        controlsPanel.setBorder(BorderFactory.createEmptyBorder(10, 20, 10, 20));

        controlsPanel.add(new JLabel("Batch: "));
        batchCombo = new JComboBox<>();
        batchCombo.setPreferredSize(new Dimension(200, 30));
        controlsPanel.add(batchCombo);

        controlsPanel.add(Box.createHorizontalStrut(20));

        controlsPanel.add(new JLabel("Date: "));
        dateField = new JTextField(java.time.LocalDate.now().toString(), 12);
        dateField.setPreferredSize(new Dimension(120, 30));
        controlsPanel.add(dateField);

        controlsPanel.add(Box.createHorizontalStrut(10));

        loadStudentsButton = new JButton("Load Students");
        styleButton(loadStudentsButton, new Color(33, 150, 243));
        loadStudentsButton.addActionListener(e -> loadBatchStudents());
        controlsPanel.add(loadStudentsButton);

        controlsPanel.add(Box.createHorizontalStrut(10));

        markButton = new JButton("Save Attendance");
        styleButton(markButton, new Color(76, 175, 80));
        markButton.addActionListener(e -> saveAttendance());
        controlsPanel.add(markButton);

        controlsPanel.add(Box.createHorizontalStrut(10));

        viewHistoryButton = new JButton("View History");
        styleButton(viewHistoryButton, new Color(156, 39, 176));
        viewHistoryButton.addActionListener(e -> viewAttendanceHistory());
        controlsPanel.add(viewHistoryButton);

        controlsPanel.add(Box.createHorizontalStrut(10));

        reportButton = new JButton("Attendance Report");
        styleButton(reportButton, new Color(255, 152, 0));
        reportButton.addActionListener(e -> showAttendanceReport());
        controlsPanel.add(reportButton);

        // Top combined panel
        JPanel topPanel = new JPanel(new BorderLayout());
        topPanel.add(headerPanel, BorderLayout.NORTH);
        topPanel.add(controlsPanel, BorderLayout.SOUTH);

        // Table
        String[] columns = {"Student ID", "Student Name", "Present", "Absent", "Late", "Leave", "Remarks"};
        tableModel = new DefaultTableModel(columns, 0) {
            @Override
            public Class<?> getColumnClass(int columnIndex) {
                if (columnIndex >= 2 && columnIndex <= 5) return Boolean.class;
                return String.class;
            }

            @Override
            public boolean isCellEditable(int row, int column) {
                return column >= 2;
            }
        };

        attendanceTable = new JTable(tableModel);
        attendanceTable.setRowHeight(30);
        attendanceTable.getTableHeader().setFont(new Font("Arial", Font.BOLD, 12));
        attendanceTable.setFont(new Font("Arial", Font.PLAIN, 13));

        // Color renderer for status columns
        attendanceTable.getColumnModel().getColumn(0).setPreferredWidth(70);
        attendanceTable.getColumnModel().getColumn(1).setPreferredWidth(200);
        attendanceTable.getColumnModel().getColumn(6).setPreferredWidth(150);

        JScrollPane scrollPane = new JScrollPane(attendanceTable);
        scrollPane.setBorder(BorderFactory.createEmptyBorder(10, 20, 20, 20));

        add(topPanel, BorderLayout.NORTH);
        add(scrollPane, BorderLayout.CENTER);
    }

    private void styleButton(JButton button, Color color) {
        button.setBackground(color);
        button.setForeground(Color.WHITE);
        button.setFocusPainted(false);
        button.setCursor(new Cursor(Cursor.HAND_CURSOR));
        button.setFont(new Font("Arial", Font.PLAIN, 12));
    }

    private void loadBatches() {
        SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
            @Override
            protected Void doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/batches",
                    AuthService.getAuthToken()
                );
                JSONArray batches = new JSONObject(response).getJSONArray("batches");

                batchMap.clear();
                for (int i = 0; i < batches.length(); i++) {
                    JSONObject batch = batches.getJSONObject(i);
                    if (batch.getString("status").equals("ongoing")) {
                        String displayName = batch.getString("batch_name") + " (" + batch.optString("course_name", "") + ")";
                        batchMap.put(displayName, batch.getInt("batch_id"));
                    }
                }
                return null;
            }

            @Override
            protected void done() {
                batchCombo.removeAllItems();
                for (String name : batchMap.keySet()) {
                    batchCombo.addItem(name);
                }
            }
        };
        worker.execute();
    }

    private void loadBatchStudents() {
        if (batchCombo.getSelectedItem() == null) {
            JOptionPane.showMessageDialog(this, "Please select a batch", "Warning", JOptionPane.WARNING_MESSAGE);
            return;
        }

        tableModel.setRowCount(0);
        studentIds.clear();

        String selectedBatch = batchCombo.getSelectedItem().toString();
        int batchId = batchMap.get(selectedBatch);

        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/batches/" + batchId + "/students",
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("students");
            }

            @Override
            protected void done() {
                try {
                    JSONArray students = get();

                    for (int i = 0; i < students.length(); i++) {
                        JSONObject student = students.getJSONObject(i);

                        if (student.getString("status").equals("active")) {
                            studentIds.add(student.getInt("user_id"));

                            Object[] row = {
                                student.getInt("user_id"),
                                student.getString("full_name"),
                                true,   // Present (default)
                                false,  // Absent
                                false,  // Late
                                false,  // Leave
                                ""      // Remarks
                            };

                            tableModel.addRow(row);
                        }
                    }

                    if (students.length() == 0) {
                        JOptionPane.showMessageDialog(AttendancePanel.this,
                            "No students enrolled in this batch",
                            "Info",
                            JOptionPane.INFORMATION_MESSAGE);
                    }

                } catch (Exception e) {
                    JOptionPane.showMessageDialog(
                        AttendancePanel.this,
                        "Error loading students: " + e.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE
                    );
                }
            }
        };

        worker.execute();
    }

    private void saveAttendance() {
        if (tableModel.getRowCount() == 0) {
            JOptionPane.showMessageDialog(this,
                "Please load students first",
                "Warning",
                JOptionPane.WARNING_MESSAGE);
            return;
        }

        String selectedBatch = batchCombo.getSelectedItem().toString();
        int batchId = batchMap.get(selectedBatch);
        String date = dateField.getText().trim();

        if (date.isEmpty()) {
            JOptionPane.showMessageDialog(this,
                "Please enter a valid date",
                "Warning",
                JOptionPane.WARNING_MESSAGE);
            return;
        }

        SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
            @Override
            protected Void doInBackground() throws Exception {
                JSONObject jsonData = new JSONObject();
                jsonData.put("batch_id", batchId);
                jsonData.put("attendance_date", date);

                JSONArray records = new JSONArray();

                for (int i = 0; i < tableModel.getRowCount(); i++) {
                    JSONObject record = new JSONObject();
                    record.put("student_id", tableModel.getValueAt(i, 0));

                    String status = "present";
                    if ((Boolean) tableModel.getValueAt(i, 3)) status = "absent";
                    else if ((Boolean) tableModel.getValueAt(i, 4)) status = "late";
                    else if ((Boolean) tableModel.getValueAt(i, 5)) status = "leave";

                    record.put("status", status);

                    String remarks = tableModel.getValueAt(i, 6) != null ?
                        tableModel.getValueAt(i, 6).toString() : "";
                    record.put("remarks", remarks);

                    records.put(record);
                }

                jsonData.put("attendance_records", records);

                HttpUtil.sendPost(
                    Config.API_BASE_URL + "/attendance/mark",
                    jsonData.toString(),
                    AuthService.getAuthToken()
                );
                return null;
            }

            @Override
            protected void done() {
                try {
                    get();
                    JOptionPane.showMessageDialog(AttendancePanel.this,
                        "Attendance saved successfully!",
                        "Success",
                        JOptionPane.INFORMATION_MESSAGE);
                } catch (Exception ex) {
                    JOptionPane.showMessageDialog(AttendancePanel.this,
                        "Error: " + ex.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE);
                }
            }
        };
        worker.execute();
    }

    private void viewAttendanceHistory() {
        if (batchCombo.getSelectedItem() == null) {
            JOptionPane.showMessageDialog(this, "Please select a batch", "Warning", JOptionPane.WARNING_MESSAGE);
            return;
        }

        String selectedBatch = batchCombo.getSelectedItem().toString();
        int batchId = batchMap.get(selectedBatch);

        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this),
            "Attendance History - " + selectedBatch, true);
        dialog.setSize(700, 500);
        dialog.setLocationRelativeTo(this);

        String[] columns = {"Date", "Student", "Status", "Remarks", "Marked By"};
        DefaultTableModel historyModel = new DefaultTableModel(columns, 0);
        JTable table = new JTable(historyModel);
        table.setRowHeight(25);

        // Custom renderer for status
        table.getColumnModel().getColumn(2).setCellRenderer(new DefaultTableCellRenderer() {
            @Override
            public Component getTableCellRendererComponent(JTable table, Object value,
                boolean isSelected, boolean hasFocus, int row, int column) {
                Component c = super.getTableCellRendererComponent(table, value, isSelected, hasFocus, row, column);
                String status = value.toString().toLowerCase();
                if (!isSelected) {
                    switch (status) {
                        case "present": c.setBackground(new Color(200, 255, 200)); break;
                        case "absent": c.setBackground(new Color(255, 200, 200)); break;
                        case "late": c.setBackground(new Color(255, 255, 200)); break;
                        case "leave": c.setBackground(new Color(200, 200, 255)); break;
                        default: c.setBackground(Color.WHITE);
                    }
                }
                return c;
            }
        });

        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/attendance?batch_id=" + batchId,
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("attendance");
            }

            @Override
            protected void done() {
                try {
                    JSONArray records = get();
                    for (int i = 0; i < records.length(); i++) {
                        JSONObject record = records.getJSONObject(i);
                        Object[] row = {
                            record.getString("attendance_date"),
                            record.getString("student_name"),
                            record.getString("status").toUpperCase(),
                            record.optString("remarks", ""),
                            record.getString("marked_by_name")
                        };
                        historyModel.addRow(row);
                    }
                } catch (Exception ex) {
                    JOptionPane.showMessageDialog(dialog,
                        "Error: " + ex.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE);
                }
            }
        };
        worker.execute();

        dialog.add(new JScrollPane(table));
        dialog.setVisible(true);
    }

    private void showAttendanceReport() {
        if (batchCombo.getSelectedItem() == null) {
            JOptionPane.showMessageDialog(this, "Please select a batch", "Warning", JOptionPane.WARNING_MESSAGE);
            return;
        }

        String selectedBatch = batchCombo.getSelectedItem().toString();
        int batchId = batchMap.get(selectedBatch);

        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this),
            "Attendance Report - " + selectedBatch, true);
        dialog.setSize(700, 400);
        dialog.setLocationRelativeTo(this);

        String[] columns = {"Student Name", "Total Days", "Present", "Absent", "Attendance %"};
        DefaultTableModel reportModel = new DefaultTableModel(columns, 0);
        JTable table = new JTable(reportModel);
        table.setRowHeight(25);
        table.getTableHeader().setFont(new Font("Arial", Font.BOLD, 12));

        // Color renderer for percentage
        table.getColumnModel().getColumn(4).setCellRenderer(new DefaultTableCellRenderer() {
            @Override
            public Component getTableCellRendererComponent(JTable table, Object value,
                boolean isSelected, boolean hasFocus, int row, int column) {
                Component c = super.getTableCellRendererComponent(table, value, isSelected, hasFocus, row, column);
                if (!isSelected) {
                    try {
                        double pct = Double.parseDouble(value.toString());
                        if (pct >= 75) c.setBackground(new Color(200, 255, 200));
                        else if (pct >= 50) c.setBackground(new Color(255, 255, 200));
                        else c.setBackground(new Color(255, 200, 200));
                    } catch (NumberFormatException ex) {
                        c.setBackground(Color.WHITE);
                    }
                }
                return c;
            }
        });

        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/attendance/report?batch_id=" + batchId,
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("report");
            }

            @Override
            protected void done() {
                try {
                    JSONArray report = get();
                    for (int i = 0; i < report.length(); i++) {
                        JSONObject r = report.getJSONObject(i);
                        Object[] row = {
                            r.getString("student_name"),
                            r.getInt("total_days"),
                            r.getInt("present_days"),
                            r.getInt("absent_days"),
                            String.format("%.2f%%", r.getDouble("attendance_percentage"))
                        };
                        reportModel.addRow(row);
                    }
                } catch (Exception ex) {
                    JOptionPane.showMessageDialog(dialog,
                        "Error: " + ex.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE);
                }
            }
        };
        worker.execute();

        dialog.add(new JScrollPane(table));
        dialog.setVisible(true);
    }
}