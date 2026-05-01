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

public class ReportPanel extends JPanel {
    private JTabbedPane tabbedPane;

    public ReportPanel() {
        setLayout(new BorderLayout());
        setBackground(Color.WHITE);
        initComponents();
    }

    private void initComponents() {
        // Header
        JPanel headerPanel = new JPanel(new BorderLayout());
        headerPanel.setBackground(Color.WHITE);
        headerPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 10, 20));

        JLabel titleLabel = new JLabel("Reports & Certificates");
        titleLabel.setFont(new Font("Arial", Font.BOLD, 24));
        headerPanel.add(titleLabel, BorderLayout.WEST);

        // Tabbed Pane
        tabbedPane = new JTabbedPane();
        tabbedPane.setFont(new Font("Arial", Font.PLAIN, 14));

        tabbedPane.addTab("Exam Management", createExamPanel());
        tabbedPane.addTab("Results", createResultPanel());
        tabbedPane.addTab("Certificates", createCertificatePanel());
        tabbedPane.addTab("Revenue Report", createRevenuePanel());

        add(headerPanel, BorderLayout.NORTH);
        add(tabbedPane, BorderLayout.CENTER);
    }

    private void styleButton(JButton button, Color color) {
        button.setBackground(color);
        button.setForeground(Color.WHITE);
        button.setFocusPainted(false);
        button.setCursor(new Cursor(Cursor.HAND_CURSOR));
        button.setFont(new Font("Arial", Font.PLAIN, 12));
    }

    // =============== EXAM PANEL ===============
    private JPanel createExamPanel() {
        JPanel panel = new JPanel(new BorderLayout());
        panel.setBackground(Color.WHITE);

        // Toolbar
        JPanel toolbar = new JPanel(new FlowLayout(FlowLayout.LEFT));
        toolbar.setBorder(BorderFactory.createEmptyBorder(10, 10, 10, 10));

        JButton createExamBtn = new JButton("Create Exam");
        JButton addResultsBtn = new JButton("Add Results");
        JButton refreshBtn = new JButton("Refresh");

        styleButton(createExamBtn, new Color(76, 175, 80));
        styleButton(addResultsBtn, new Color(33, 150, 243));
        styleButton(refreshBtn, new Color(158, 158, 158));

        toolbar.add(createExamBtn);
        toolbar.add(addResultsBtn);
        toolbar.add(refreshBtn);

        // Table
        String[] columns = {"Exam ID", "Exam Name", "Batch", "Course", "Date", "Total Marks", "Pass Marks", "Duration (min)"};
        DefaultTableModel examModel = new DefaultTableModel(columns, 0);
        JTable examTable = new JTable(examModel);
        examTable.setRowHeight(25);

        // Load exams
        Runnable loadExams = () -> {
            examModel.setRowCount(0);
            SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
                @Override
                protected JSONArray doInBackground() throws Exception {
                    String response = HttpUtil.sendGet(
                        Config.API_BASE_URL + "/exams",
                        AuthService.getAuthToken()
                    );
                    return new JSONObject(response).getJSONArray("exams");
                }

                @Override
                protected void done() {
                    try {
                        JSONArray exams = get();
                        for (int i = 0; i < exams.length(); i++) {
                            JSONObject exam = exams.getJSONObject(i);
                            Object[] row = {
                                exam.getInt("exam_id"),
                                exam.getString("exam_name"),
                                exam.getString("batch_name"),
                                exam.getString("course_name"),
                                exam.getString("exam_date"),
                                exam.getInt("total_marks"),
                                exam.getInt("passing_marks"),
                                exam.optInt("duration_minutes", 0)
                            };
                            examModel.addRow(row);
                        }
                    } catch (Exception ex) {
                        JOptionPane.showMessageDialog(panel,
                            "Error: " + ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                    }
                }
            };
            worker.execute();
        };

        loadExams.run();
        refreshBtn.addActionListener(e -> loadExams.run());

        createExamBtn.addActionListener(e -> {
            JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Create Exam", true);
            dialog.setSize(450, 400);
            dialog.setLocationRelativeTo(this);

            JPanel formPanel = new JPanel(new GridBagLayout());
            formPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));
            GridBagConstraints gbc = new GridBagConstraints();
            gbc.fill = GridBagConstraints.HORIZONTAL;
            gbc.insets = new Insets(8, 5, 8, 5);

            JComboBox<String> batchCombo = new JComboBox<>();
            Map<String, Integer> batchMap = new HashMap<>();
            JTextField examNameField = new JTextField(20);
            JTextField examDateField = new JTextField(java.time.LocalDate.now().toString(), 20);
            JTextField totalMarksField = new JTextField("100", 20);
            JTextField passMarksField = new JTextField("40", 20);
            JTextField durationField = new JTextField("60", 20);

            // Load batches
            SwingWorker<Void, Void> loadWorker = new SwingWorker<Void, Void>() {
                @Override
                protected Void doInBackground() throws Exception {
                    String response = HttpUtil.sendGet(Config.API_BASE_URL + "/batches", AuthService.getAuthToken());
                    JSONArray batches = new JSONObject(response).getJSONArray("batches");
                    for (int i = 0; i < batches.length(); i++) {
                        JSONObject b = batches.getJSONObject(i);
                        String name = b.getString("batch_name");
                        batchMap.put(name, b.getInt("batch_id"));
                    }
                    return null;
                }
                @Override
                protected void done() {
                    for (String name : batchMap.keySet()) batchCombo.addItem(name);
                }
            };
            loadWorker.execute();

            int row = 0;
            addFormField(formPanel, gbc, row++, "Batch:", batchCombo);
            addFormField(formPanel, gbc, row++, "Exam Name:", examNameField);
            addFormField(formPanel, gbc, row++, "Exam Date:", examDateField);
            addFormField(formPanel, gbc, row++, "Total Marks:", totalMarksField);
            addFormField(formPanel, gbc, row++, "Passing Marks:", passMarksField);
            addFormField(formPanel, gbc, row++, "Duration (min):", durationField);

            JPanel btnPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
            JButton saveBtn = new JButton("Create");
            styleButton(saveBtn, new Color(76, 175, 80));

            saveBtn.addActionListener(ev -> {
                SwingWorker<Void, Void> saveWorker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject json = new JSONObject();
                        json.put("batch_id", batchMap.get(batchCombo.getSelectedItem().toString()));
                        json.put("exam_name", examNameField.getText().trim());
                        json.put("exam_date", examDateField.getText().trim());
                        json.put("total_marks", Integer.parseInt(totalMarksField.getText().trim()));
                        json.put("passing_marks", Integer.parseInt(passMarksField.getText().trim()));
                        json.put("duration_minutes", Integer.parseInt(durationField.getText().trim()));
                        HttpUtil.sendPost(Config.API_BASE_URL + "/exams", json.toString(), AuthService.getAuthToken());
                        return null;
                    }
                    @Override
                    protected void done() {
                        try {
                            get();
                            JOptionPane.showMessageDialog(dialog, "Exam created!", "Success", JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadExams.run();
                        } catch (Exception ex2) {
                            JOptionPane.showMessageDialog(dialog, "Error: " + ex2.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                        }
                    }
                };
                saveWorker.execute();
            });

            btnPanel.add(saveBtn);
            gbc.gridx = 0; gbc.gridy = row; gbc.gridwidth = 2;
            formPanel.add(btnPanel, gbc);
            dialog.add(new JScrollPane(formPanel));
            dialog.setVisible(true);
        });

        addResultsBtn.addActionListener(e -> {
            int selectedRow = examTable.getSelectedRow();
            if (selectedRow == -1) {
                JOptionPane.showMessageDialog(panel, "Select an exam first", "Warning", JOptionPane.WARNING_MESSAGE);
                return;
            }

            int examId = (int) examModel.getValueAt(selectedRow, 0);
            String examName = examModel.getValueAt(selectedRow, 1).toString();
            int totalMarks = (int) examModel.getValueAt(selectedRow, 5);

            // Determine batch_id from selected exam row info
            String batchName = examModel.getValueAt(selectedRow, 2).toString();

            JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this),
                "Add Results - " + examName, true);
            dialog.setSize(600, 500);
            dialog.setLocationRelativeTo(this);

            String[] resultCols = {"Student ID", "Student Name", "Marks Obtained", "Remarks"};
            DefaultTableModel resultInputModel = new DefaultTableModel(resultCols, 0) {
                @Override
                public boolean isCellEditable(int row2, int column) {
                    return column >= 2;
                }
            };
            JTable resultInputTable = new JTable(resultInputModel);
            resultInputTable.setRowHeight(28);

            // Load students for the batch
            SwingWorker<Void, Void> loadWorker = new SwingWorker<Void, Void>() {
                @Override
                protected Void doInBackground() throws Exception {
                    // Get batches to find batch_id
                    String batchResponse = HttpUtil.sendGet(Config.API_BASE_URL + "/batches", AuthService.getAuthToken());
                    JSONArray batches = new JSONObject(batchResponse).getJSONArray("batches");
                    int batchId = -1;
                    for (int i = 0; i < batches.length(); i++) {
                        if (batches.getJSONObject(i).getString("batch_name").equals(batchName)) {
                            batchId = batches.getJSONObject(i).getInt("batch_id");
                            break;
                        }
                    }

                    if (batchId > 0) {
                        String studentsResponse = HttpUtil.sendGet(
                            Config.API_BASE_URL + "/batches/" + batchId + "/students",
                            AuthService.getAuthToken()
                        );
                        JSONArray students = new JSONObject(studentsResponse).getJSONArray("students");

                        for (int i = 0; i < students.length(); i++) {
                            JSONObject s = students.getJSONObject(i);
                            if (s.getString("status").equals("active")) {
                                SwingUtilities.invokeLater(() -> {
                                    try {
                                        Object[] row2 = {
                                            s.getInt("user_id"),
                                            s.getString("full_name"),
                                            0,
                                            ""
                                        };
                                        resultInputModel.addRow(row2);
                                    } catch (Exception ex) { ex.printStackTrace(); }
                                });
                            }
                        }
                    }
                    return null;
                }
            };
            loadWorker.execute();

            JPanel bottomPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
            JButton saveResultsBtn = new JButton("Save Results");
            styleButton(saveResultsBtn, new Color(76, 175, 80));

            saveResultsBtn.addActionListener(ev -> {
                SwingWorker<Void, Void> saveWorker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject json = new JSONObject();
                        json.put("total_marks", totalMarks);
                        JSONArray results = new JSONArray();

                        for (int i = 0; i < resultInputModel.getRowCount(); i++) {
                            JSONObject r = new JSONObject();
                            r.put("student_id", resultInputModel.getValueAt(i, 0));
                            r.put("marks_obtained", Double.parseDouble(resultInputModel.getValueAt(i, 2).toString()));
                            r.put("remarks", resultInputModel.getValueAt(i, 3) != null ?
                                resultInputModel.getValueAt(i, 3).toString() : "");
                            results.put(r);
                        }

                        json.put("results", results);
                        HttpUtil.sendPost(Config.API_BASE_URL + "/exams/" + examId + "/results",
                            json.toString(), AuthService.getAuthToken());
                        return null;
                    }
                    @Override
                    protected void done() {
                        try {
                            get();
                            JOptionPane.showMessageDialog(dialog, "Results saved!", "Success", JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                        } catch (Exception ex2) {
                            JOptionPane.showMessageDialog(dialog, "Error: " + ex2.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                        }
                    }
                };
                saveWorker.execute();
            });

            bottomPanel.add(saveResultsBtn);
            dialog.add(new JScrollPane(resultInputTable), BorderLayout.CENTER);
            dialog.add(bottomPanel, BorderLayout.SOUTH);
            dialog.setVisible(true);
        });

        panel.add(toolbar, BorderLayout.NORTH);
        panel.add(new JScrollPane(examTable), BorderLayout.CENTER);

        return panel;
    }

    // =============== RESULT PANEL ===============
    private JPanel createResultPanel() {
        JPanel panel = new JPanel(new BorderLayout());
        panel.setBackground(Color.WHITE);

        JPanel toolbar = new JPanel(new FlowLayout(FlowLayout.LEFT));
        toolbar.setBorder(BorderFactory.createEmptyBorder(10, 10, 10, 10));

        toolbar.add(new JLabel("Student ID or Exam ID: "));
        JTextField searchField = new JTextField(10);
        toolbar.add(searchField);

        JButton searchByStudentBtn = new JButton("Search by Student");
        JButton searchByExamBtn = new JButton("Search by Exam");
        styleButton(searchByStudentBtn, new Color(33, 150, 243));
        styleButton(searchByExamBtn, new Color(156, 39, 176));
        toolbar.add(searchByStudentBtn);
        toolbar.add(searchByExamBtn);

        String[] columns = {"Exam", "Course", "Date", "Student", "Marks", "Total", "Grade", "Remarks"};
        DefaultTableModel resultModel = new DefaultTableModel(columns, 0);
        JTable resultTable = new JTable(resultModel);
        resultTable.setRowHeight(25);

        // Color code grades
        resultTable.getColumnModel().getColumn(6).setCellRenderer(new DefaultTableCellRenderer() {
            @Override
            public Component getTableCellRendererComponent(JTable table, Object value,
                boolean isSelected, boolean hasFocus, int row, int column) {
                Component c = super.getTableCellRendererComponent(table, value, isSelected, hasFocus, row, column);
                if (!isSelected && value != null) {
                    String grade = value.toString();
                    switch (grade) {
                        case "A+": case "A": c.setBackground(new Color(200, 255, 200)); break;
                        case "B+": case "B": c.setBackground(new Color(200, 230, 255)); break;
                        case "C": case "D": c.setBackground(new Color(255, 255, 200)); break;
                        case "F": c.setBackground(new Color(255, 200, 200)); break;
                        default: c.setBackground(Color.WHITE);
                    }
                }
                return c;
            }
        });

        searchByStudentBtn.addActionListener(e -> {
            String id = searchField.getText().trim();
            if (id.isEmpty()) return;
            resultModel.setRowCount(0);

            SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
                @Override
                protected JSONArray doInBackground() throws Exception {
                    String response = HttpUtil.sendGet(
                        Config.API_BASE_URL + "/students/" + id + "/results",
                        AuthService.getAuthToken()
                    );
                    return new JSONObject(response).getJSONArray("results");
                }
                @Override
                protected void done() {
                    try {
                        JSONArray results = get();
                        for (int i = 0; i < results.length(); i++) {
                            JSONObject r = results.getJSONObject(i);
                            Object[] row = {
                                r.getString("exam_name"),
                                r.getString("course_name"),
                                r.getString("exam_date"),
                                "Student ID: " + id,
                                r.getDouble("marks_obtained"),
                                r.getInt("total_marks"),
                                r.getString("grade"),
                                r.optString("remarks", "")
                            };
                            resultModel.addRow(row);
                        }
                    } catch (Exception ex) {
                        JOptionPane.showMessageDialog(panel, "Error: " + ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                    }
                }
            };
            worker.execute();
        });

        searchByExamBtn.addActionListener(e -> {
            String id = searchField.getText().trim();
            if (id.isEmpty()) return;
            resultModel.setRowCount(0);

            SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
                @Override
                protected JSONArray doInBackground() throws Exception {
                    String response = HttpUtil.sendGet(
                        Config.API_BASE_URL + "/exams/" + id + "/results",
                        AuthService.getAuthToken()
                    );
                    return new JSONObject(response).getJSONArray("results");
                }
                @Override
                protected void done() {
                    try {
                        JSONArray results = get();
                        for (int i = 0; i < results.length(); i++) {
                            JSONObject r = results.getJSONObject(i);
                            Object[] row = {
                                "Exam ID: " + id,
                                "",
                                "",
                                r.getString("student_name"),
                                r.getDouble("marks_obtained"),
                                r.getInt("total_marks"),
                                r.getString("grade"),
                                r.optString("remarks", "")
                            };
                            resultModel.addRow(row);
                        }
                    } catch (Exception ex) {
                        JOptionPane.showMessageDialog(panel, "Error: " + ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                    }
                }
            };
            worker.execute();
        });

        panel.add(toolbar, BorderLayout.NORTH);
        panel.add(new JScrollPane(resultTable), BorderLayout.CENTER);

        return panel;
    }

    // =============== CERTIFICATE PANEL ===============
    private JPanel createCertificatePanel() {
        JPanel panel = new JPanel(new BorderLayout());
        panel.setBackground(Color.WHITE);

        JPanel toolbar = new JPanel(new FlowLayout(FlowLayout.LEFT));
        toolbar.setBorder(BorderFactory.createEmptyBorder(10, 10, 10, 10));

        JButton issueCertBtn = new JButton("Issue Certificate");
        JButton verifyBtn = new JButton("Verify Certificate");
        JButton refreshBtn = new JButton("Refresh");

        styleButton(issueCertBtn, new Color(76, 175, 80));
        styleButton(verifyBtn, new Color(33, 150, 243));
        styleButton(refreshBtn, new Color(158, 158, 158));

        toolbar.add(issueCertBtn);
        toolbar.add(verifyBtn);
        toolbar.add(refreshBtn);

        String[] columns = {"Certificate #", "Student", "Course", "Grade", "Issue Date"};
        DefaultTableModel certModel = new DefaultTableModel(columns, 0);
        JTable certTable = new JTable(certModel);
        certTable.setRowHeight(25);

        Runnable loadCerts = () -> {
            certModel.setRowCount(0);
            SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
                @Override
                protected JSONArray doInBackground() throws Exception {
                    String response = HttpUtil.sendGet(
                        Config.API_BASE_URL + "/certificates",
                        AuthService.getAuthToken()
                    );
                    return new JSONObject(response).getJSONArray("certificates");
                }
                @Override
                protected void done() {
                    try {
                        JSONArray certs = get();
                        for (int i = 0; i < certs.length(); i++) {
                            JSONObject c = certs.getJSONObject(i);
                            Object[] row = {
                                c.getString("certificate_number"),
                                c.getString("student_name"),
                                c.getString("course_name"),
                                c.getString("grade"),
                                c.getString("issue_date")
                            };
                            certModel.addRow(row);
                        }
                    } catch (Exception ex) {
                        JOptionPane.showMessageDialog(panel, "Error: " + ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                    }
                }
            };
            worker.execute();
        };

        loadCerts.run();
        refreshBtn.addActionListener(e -> loadCerts.run());

        issueCertBtn.addActionListener(e -> {
            JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Issue Certificate", true);
            dialog.setSize(450, 350);
            dialog.setLocationRelativeTo(this);

            JPanel formPanel = new JPanel(new GridBagLayout());
            formPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));
            GridBagConstraints gbc = new GridBagConstraints();
            gbc.fill = GridBagConstraints.HORIZONTAL;
            gbc.insets = new Insets(8, 5, 8, 5);

            JComboBox<String> studentCombo = new JComboBox<>();
            JComboBox<String> courseCombo = new JComboBox<>();
            String[] grades = {"A+", "A", "B+", "B", "C", "D"};
            JComboBox<String> gradeCombo = new JComboBox<>(grades);
            JTextField issueDateField = new JTextField(java.time.LocalDate.now().toString(), 20);

            Map<String, Integer> studentMap = new HashMap<>();
            Map<String, Integer> courseMap = new HashMap<>();

            SwingWorker<Void, Void> loadWorker = new SwingWorker<Void, Void>() {
                @Override
                protected Void doInBackground() throws Exception {
                    String studResponse = HttpUtil.sendGet(Config.API_BASE_URL + "/users?role=student", AuthService.getAuthToken());
                    JSONArray students = new JSONObject(studResponse).getJSONArray("users");
                    for (int i = 0; i < students.length(); i++) {
                        JSONObject s = students.getJSONObject(i);
                        String name = s.getString("full_name");
                        studentMap.put(name, s.getInt("user_id"));
                    }

                    String courseResponse = HttpUtil.sendGet(Config.API_BASE_URL + "/courses", AuthService.getAuthToken());
                    JSONArray courses = new JSONObject(courseResponse).getJSONArray("courses");
                    for (int i = 0; i < courses.length(); i++) {
                        JSONObject c = courses.getJSONObject(i);
                        String name = c.getString("course_name");
                        courseMap.put(name, c.getInt("course_id"));
                    }
                    return null;
                }
                @Override
                protected void done() {
                    for (String n : studentMap.keySet()) studentCombo.addItem(n);
                    for (String n : courseMap.keySet()) courseCombo.addItem(n);
                }
            };
            loadWorker.execute();

            int row = 0;
            addFormField(formPanel, gbc, row++, "Student:", studentCombo);
            addFormField(formPanel, gbc, row++, "Course:", courseCombo);
            addFormField(formPanel, gbc, row++, "Grade:", gradeCombo);
            addFormField(formPanel, gbc, row++, "Issue Date:", issueDateField);

            JPanel btnPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
            JButton issueBtn = new JButton("Issue");
            styleButton(issueBtn, new Color(76, 175, 80));

            issueBtn.addActionListener(ev -> {
                SwingWorker<String, Void> issueWorker = new SwingWorker<String, Void>() {
                    @Override
                    protected String doInBackground() throws Exception {
                        JSONObject json = new JSONObject();
                        json.put("student_id", studentMap.get(studentCombo.getSelectedItem().toString()));
                        json.put("course_id", courseMap.get(courseCombo.getSelectedItem().toString()));
                        json.put("grade", gradeCombo.getSelectedItem().toString());
                        json.put("issue_date", issueDateField.getText().trim());

                        String response = HttpUtil.sendPost(Config.API_BASE_URL + "/certificates",
                            json.toString(), AuthService.getAuthToken());
                        return new JSONObject(response).getString("certificate_number");
                    }
                    @Override
                    protected void done() {
                        try {
                            String certNum = get();
                            JOptionPane.showMessageDialog(dialog,
                                "Certificate issued!\nNumber: " + certNum,
                                "Success", JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadCerts.run();
                        } catch (Exception ex2) {
                            JOptionPane.showMessageDialog(dialog, "Error: " + ex2.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                        }
                    }
                };
                issueWorker.execute();
            });

            btnPanel.add(issueBtn);
            gbc.gridx = 0; gbc.gridy = row; gbc.gridwidth = 2;
            formPanel.add(btnPanel, gbc);
            dialog.add(new JScrollPane(formPanel));
            dialog.setVisible(true);
        });

        verifyBtn.addActionListener(e -> {
            String certNumber = JOptionPane.showInputDialog(panel, "Enter Certificate Number:");
            if (certNumber == null || certNumber.trim().isEmpty()) return;

            SwingWorker<JSONObject, Void> worker = new SwingWorker<JSONObject, Void>() {
                @Override
                protected JSONObject doInBackground() throws Exception {
                    String response = HttpUtil.sendGet(
                        Config.API_BASE_URL + "/certificates/verify/" + certNumber.trim(),
                        null
                    );
                    return new JSONObject(response);
                }
                @Override
                protected void done() {
                    try {
                        JSONObject result = get();
                        if (result.getBoolean("valid")) {
                            JSONObject cert = result.getJSONObject("certificate");
                            String msg = "✅ Certificate is VALID!\n\n" +
                                "Student: " + cert.getString("student_name") + "\n" +
                                "Course: " + cert.getString("course_name") + "\n" +
                                "Grade: " + cert.getString("grade") + "\n" +
                                "Issue Date: " + cert.getString("issue_date") + "\n" +
                                "Certificate #: " + cert.getString("certificate_number");
                            JOptionPane.showMessageDialog(panel, msg, "Certificate Valid", JOptionPane.INFORMATION_MESSAGE);
                        } else {
                            JOptionPane.showMessageDialog(panel, "❌ Certificate NOT FOUND!", "Invalid", JOptionPane.ERROR_MESSAGE);
                        }
                    } catch (Exception ex) {
                        JOptionPane.showMessageDialog(panel, "Certificate not found or error occurred", "Error", JOptionPane.ERROR_MESSAGE);
                    }
                }
            };
            worker.execute();
        });

        panel.add(toolbar, BorderLayout.NORTH);
        panel.add(new JScrollPane(certTable), BorderLayout.CENTER);

        return panel;
    }

    // =============== REVENUE PANEL ===============
    private JPanel createRevenuePanel() {
        JPanel panel = new JPanel(new BorderLayout());
        panel.setBackground(Color.WHITE);

        JPanel toolbar = new JPanel(new FlowLayout(FlowLayout.LEFT));
        toolbar.setBorder(BorderFactory.createEmptyBorder(10, 10, 10, 10));

        JButton loadBtn = new JButton("Load Revenue Data");
        styleButton(loadBtn, new Color(33, 150, 243));
        toolbar.add(loadBtn);

        String[] columns = {"Month", "Revenue (₹)"};
        DefaultTableModel revenueModel = new DefaultTableModel(columns, 0);
        JTable revenueTable = new JTable(revenueModel);
        revenueTable.setRowHeight(28);
        revenueTable.getTableHeader().setFont(new Font("Arial", Font.BOLD, 13));
        revenueTable.setFont(new Font("Arial", Font.PLAIN, 13));

        loadBtn.addActionListener(e -> {
            revenueModel.setRowCount(0);
            SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
                @Override
                protected JSONArray doInBackground() throws Exception {
                    String response = HttpUtil.sendGet(
                        Config.API_BASE_URL + "/dashboard/revenue-chart",
                        AuthService.getAuthToken()
                    );
                    return new JSONObject(response).getJSONArray("revenue_data");
                }
                @Override
                protected void done() {
                    try {
                        JSONArray data = get();
                        double grandTotal = 0;
                        for (int i = 0; i < data.length(); i++) {
                            JSONObject d = data.getJSONObject(i);
                            double total = d.getDouble("total");
                            grandTotal += total;
                            Object[] row = {
                                d.getString("month"),
                                String.format("₹%.2f", total)
                            };
                            revenueModel.addRow(row);
                        }
                        // Grand total row
                        revenueModel.addRow(new Object[]{"GRAND TOTAL", String.format("₹%.2f", grandTotal)});
                    } catch (Exception ex) {
                        JOptionPane.showMessageDialog(panel, "Error: " + ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                    }
                }
            };
            worker.execute();
        });

        panel.add(toolbar, BorderLayout.NORTH);
        panel.add(new JScrollPane(revenueTable), BorderLayout.CENTER);

        return panel;
    }

    private void addFormField(JPanel panel, GridBagConstraints gbc, int row, String label, Component field) {
        gbc.gridx = 0;
        gbc.gridy = row;
        gbc.gridwidth = 1;
        gbc.weightx = 0.3;
        JLabel jLabel = new JLabel(label);
        jLabel.setFont(new Font("Arial", Font.PLAIN, 13));
        panel.add(jLabel, gbc);

        gbc.gridx = 1;
        gbc.weightx = 0.7;
        panel.add(field, gbc);
    }
}