package com.ice.ui;

import com.ice.config.Config;
import com.ice.services.AuthService;
import com.ice.utils.HttpUtil;
import org.json.JSONArray;
import org.json.JSONObject;

import javax.swing.*;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.util.HashMap;
import java.util.Map;

public class BatchManagementPanel extends JPanel {
    private JTable batchTable;
    private DefaultTableModel tableModel;
    private JButton addButton, editButton, refreshButton, enrollButton, viewStudentsButton;
    private Map<String, Integer> courseMap = new HashMap<>();
    private Map<String, Integer> teacherMap = new HashMap<>();

    public BatchManagementPanel() {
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

        JLabel titleLabel = new JLabel("Batch Management");
        titleLabel.setFont(new Font("Arial", Font.BOLD, 24));

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        buttonPanel.setOpaque(false);

        addButton = new JButton("New Batch");
        editButton = new JButton("Edit Batch");
        enrollButton = new JButton("Enroll Student");
        viewStudentsButton = new JButton("View Students");
        refreshButton = new JButton("Refresh");

        styleButton(addButton, new Color(76, 175, 80));
        styleButton(editButton, new Color(33, 150, 243));
        styleButton(enrollButton, new Color(255, 152, 0));
        styleButton(viewStudentsButton, new Color(156, 39, 176));
        styleButton(refreshButton, new Color(158, 158, 158));

        addButton.addActionListener(e -> showAddBatchDialog());
        editButton.addActionListener(e -> showEditBatchDialog());
        enrollButton.addActionListener(e -> showEnrollStudentDialog());
        viewStudentsButton.addActionListener(e -> viewBatchStudents());
        refreshButton.addActionListener(e -> loadBatches());

        buttonPanel.add(addButton);
        buttonPanel.add(editButton);
        buttonPanel.add(enrollButton);
        buttonPanel.add(viewStudentsButton);
        buttonPanel.add(refreshButton);

        headerPanel.add(titleLabel, BorderLayout.WEST);
        headerPanel.add(buttonPanel, BorderLayout.EAST);

        // Table
        String[] columns = {"ID", "Batch Name", "Course", "Teacher", "Start Date", "End Date", "Timing", "Max Students", "Status"};
        tableModel = new DefaultTableModel(columns, 0) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };

        batchTable = new JTable(tableModel);
        batchTable.setRowHeight(28);
        batchTable.getTableHeader().setFont(new Font("Arial", Font.BOLD, 12));
        batchTable.setFont(new Font("Arial", Font.PLAIN, 12));
        batchTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);

        JScrollPane scrollPane = new JScrollPane(batchTable);
        scrollPane.setBorder(BorderFactory.createEmptyBorder(10, 20, 20, 20));

        add(headerPanel, BorderLayout.NORTH);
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
        tableModel.setRowCount(0);

        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/batches",
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("batches");
            }

            @Override
            protected void done() {
                try {
                    JSONArray batches = get();

                    for (int i = 0; i < batches.length(); i++) {
                        JSONObject batch = batches.getJSONObject(i);

                        Object[] row = {
                            batch.getInt("batch_id"),
                            batch.getString("batch_name"),
                            batch.optString("course_name", "N/A"),
                            batch.optString("teacher_name", "Not Assigned"),
                            batch.getString("start_date"),
                            batch.optString("end_date", "N/A"),
                            batch.optString("timing", "N/A"),
                            batch.getInt("max_students"),
                            batch.getString("status").toUpperCase()
                        };

                        tableModel.addRow(row);
                    }

                } catch (Exception e) {
                    JOptionPane.showMessageDialog(
                        BatchManagementPanel.this,
                        "Error loading batches: " + e.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE
                    );
                }
            }
        };

        worker.execute();
    }

    private void loadCoursesAndTeachers(JComboBox<String> courseCombo, JComboBox<String> teacherCombo) {
        SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
            @Override
            protected Void doInBackground() throws Exception {
                // Load courses
                String courseResponse = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/courses",
                    AuthService.getAuthToken()
                );
                JSONArray courses = new JSONObject(courseResponse).getJSONArray("courses");

                courseMap.clear();
                for (int i = 0; i < courses.length(); i++) {
                    JSONObject course = courses.getJSONObject(i);
                    String displayName = course.getString("course_code") + " - " + course.getString("course_name");
                    courseMap.put(displayName, course.getInt("course_id"));
                }

                // Load teachers
                String teacherResponse = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/users?role=teacher",
                    AuthService.getAuthToken()
                );
                JSONArray teachers = new JSONObject(teacherResponse).getJSONArray("users");

                teacherMap.clear();
                for (int i = 0; i < teachers.length(); i++) {
                    JSONObject teacher = teachers.getJSONObject(i);
                    String displayName = teacher.getString("full_name");
                    teacherMap.put(displayName, teacher.getInt("user_id"));
                }

                return null;
            }

            @Override
            protected void done() {
                try {
                    get();
                    for (String name : courseMap.keySet()) {
                        courseCombo.addItem(name);
                    }
                    teacherCombo.addItem("-- Not Assigned --");
                    for (String name : teacherMap.keySet()) {
                        teacherCombo.addItem(name);
                    }
                } catch (Exception ex) {
                    ex.printStackTrace();
                }
            }
        };
        worker.execute();
    }

    private void showAddBatchDialog() {
        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Add New Batch", true);
        dialog.setSize(500, 500);
        dialog.setLocationRelativeTo(this);

        JPanel panel = new JPanel(new GridBagLayout());
        panel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(8, 5, 8, 5);

        JTextField batchNameField = new JTextField(20);
        JComboBox<String> courseCombo = new JComboBox<>();
        JComboBox<String> teacherCombo = new JComboBox<>();
        JTextField startDateField = new JTextField("YYYY-MM-DD", 20);
        JTextField endDateField = new JTextField("YYYY-MM-DD", 20);
        JTextField timingField = new JTextField("e.g., 10:00 AM - 12:00 PM", 20);
        JTextField maxStudentsField = new JTextField("30", 20);
        String[] statuses = {"upcoming", "ongoing", "completed"};
        JComboBox<String> statusCombo = new JComboBox<>(statuses);

        loadCoursesAndTeachers(courseCombo, teacherCombo);

        int row = 0;
        addFormField(panel, gbc, row++, "Batch Name *:", batchNameField);
        addFormField(panel, gbc, row++, "Course *:", courseCombo);
        addFormField(panel, gbc, row++, "Teacher:", teacherCombo);
        addFormField(panel, gbc, row++, "Start Date *:", startDateField);
        addFormField(panel, gbc, row++, "End Date:", endDateField);
        addFormField(panel, gbc, row++, "Timing *:", timingField);
        addFormField(panel, gbc, row++, "Max Students:", maxStudentsField);
        addFormField(panel, gbc, row++, "Status:", statusCombo);

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton saveButton = new JButton("Create Batch");
        JButton cancelButton = new JButton("Cancel");

        styleButton(saveButton, new Color(76, 175, 80));
        styleButton(cancelButton, new Color(158, 158, 158));

        saveButton.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                if (batchNameField.getText().trim().isEmpty() ||
                    courseCombo.getSelectedItem() == null) {
                    JOptionPane.showMessageDialog(dialog,
                        "Please fill all required fields",
                        "Validation Error",
                        JOptionPane.ERROR_MESSAGE);
                    return;
                }

                SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject jsonData = new JSONObject();
                        jsonData.put("batch_name", batchNameField.getText().trim());

                        String selectedCourse = courseCombo.getSelectedItem().toString();
                        jsonData.put("course_id", courseMap.get(selectedCourse));

                        String selectedTeacher = teacherCombo.getSelectedItem().toString();
                        if (!selectedTeacher.equals("-- Not Assigned --")) {
                            jsonData.put("teacher_id", teacherMap.get(selectedTeacher));
                        }

                        jsonData.put("start_date", startDateField.getText().trim());
                        if (!endDateField.getText().trim().equals("YYYY-MM-DD")) {
                            jsonData.put("end_date", endDateField.getText().trim());
                        }
                        jsonData.put("timing", timingField.getText().trim());
                        jsonData.put("max_students", Integer.parseInt(maxStudentsField.getText().trim()));
                        jsonData.put("status", statusCombo.getSelectedItem().toString());

                        HttpUtil.sendPost(
                            Config.API_BASE_URL + "/batches",
                            jsonData.toString(),
                            AuthService.getAuthToken()
                        );
                        return null;
                    }

                    @Override
                    protected void done() {
                        try {
                            get();
                            JOptionPane.showMessageDialog(dialog,
                                "Batch created successfully!",
                                "Success",
                                JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadBatches();
                        } catch (Exception ex) {
                            JOptionPane.showMessageDialog(dialog,
                                "Error: " + ex.getMessage(),
                                "Error",
                                JOptionPane.ERROR_MESSAGE);
                        }
                    }
                };
                worker.execute();
            }
        });

        cancelButton.addActionListener(e -> dialog.dispose());

        buttonPanel.add(saveButton);
        buttonPanel.add(cancelButton);

        gbc.gridx = 0;
        gbc.gridy = row;
        gbc.gridwidth = 2;
        panel.add(buttonPanel, gbc);

        dialog.add(new JScrollPane(panel));
        dialog.setVisible(true);
    }

    private void showEditBatchDialog() {
        int selectedRow = batchTable.getSelectedRow();
        if (selectedRow == -1) {
            JOptionPane.showMessageDialog(this,
                "Please select a batch to edit",
                "No Selection",
                JOptionPane.WARNING_MESSAGE);
            return;
        }

        int batchId = (int) tableModel.getValueAt(selectedRow, 0);

        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Edit Batch", true);
        dialog.setSize(500, 400);
        dialog.setLocationRelativeTo(this);

        JPanel panel = new JPanel(new GridBagLayout());
        panel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(8, 5, 8, 5);

        JTextField batchNameField = new JTextField(tableModel.getValueAt(selectedRow, 1).toString(), 20);
        JTextField timingField = new JTextField(tableModel.getValueAt(selectedRow, 6).toString(), 20);
        JTextField maxStudentsField = new JTextField(tableModel.getValueAt(selectedRow, 7).toString(), 20);
        String[] statuses = {"upcoming", "ongoing", "completed"};
        JComboBox<String> statusCombo = new JComboBox<>(statuses);
        statusCombo.setSelectedItem(tableModel.getValueAt(selectedRow, 8).toString().toLowerCase());

        int row = 0;
        addFormField(panel, gbc, row++, "Batch Name:", batchNameField);
        addFormField(panel, gbc, row++, "Timing:", timingField);
        addFormField(panel, gbc, row++, "Max Students:", maxStudentsField);
        addFormField(panel, gbc, row++, "Status:", statusCombo);

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton saveButton = new JButton("Update Batch");
        JButton cancelButton = new JButton("Cancel");

        styleButton(saveButton, new Color(33, 150, 243));
        styleButton(cancelButton, new Color(158, 158, 158));

        saveButton.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject jsonData = new JSONObject();
                        jsonData.put("batch_name", batchNameField.getText().trim());
                        jsonData.put("timing", timingField.getText().trim());
                        jsonData.put("max_students", Integer.parseInt(maxStudentsField.getText().trim()));
                        jsonData.put("status", statusCombo.getSelectedItem().toString());

                        HttpUtil.sendPut(
                            Config.API_BASE_URL + "/batches/" + batchId,
                            jsonData.toString(),
                            AuthService.getAuthToken()
                        );
                        return null;
                    }

                    @Override
                    protected void done() {
                        try {
                            get();
                            JOptionPane.showMessageDialog(dialog,
                                "Batch updated successfully!",
                                "Success",
                                JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadBatches();
                        } catch (Exception ex) {
                            JOptionPane.showMessageDialog(dialog,
                                "Error: " + ex.getMessage(),
                                "Error",
                                JOptionPane.ERROR_MESSAGE);
                        }
                    }
                };
                worker.execute();
            }
        });

        cancelButton.addActionListener(e -> dialog.dispose());

        buttonPanel.add(saveButton);
        buttonPanel.add(cancelButton);

        gbc.gridx = 0;
        gbc.gridy = row;
        gbc.gridwidth = 2;
        panel.add(buttonPanel, gbc);

        dialog.add(new JScrollPane(panel));
        dialog.setVisible(true);
    }

    private void showEnrollStudentDialog() {
        int selectedRow = batchTable.getSelectedRow();
        if (selectedRow == -1) {
            JOptionPane.showMessageDialog(this,
                "Please select a batch first",
                "No Selection",
                JOptionPane.WARNING_MESSAGE);
            return;
        }

        int batchId = (int) tableModel.getValueAt(selectedRow, 0);
        String batchName = tableModel.getValueAt(selectedRow, 1).toString();

        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this),
            "Enroll Student in " + batchName, true);
        dialog.setSize(450, 350);
        dialog.setLocationRelativeTo(this);

        JPanel panel = new JPanel(new GridBagLayout());
        panel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(8, 5, 8, 5);

        JComboBox<String> studentCombo = new JComboBox<>();
        JTextField feeField = new JTextField(20);
        JTextField paidAmountField = new JTextField("0", 20);
        JTextField enrollDateField = new JTextField(java.time.LocalDate.now().toString(), 20);

        Map<String, Integer> studentMap = new HashMap<>();

        // Load students
        SwingWorker<Void, Void> loadWorker = new SwingWorker<Void, Void>() {
            @Override
            protected Void doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/users?role=student",
                    AuthService.getAuthToken()
                );
                JSONArray students = new JSONObject(response).getJSONArray("users");

                for (int i = 0; i < students.length(); i++) {
                    JSONObject student = students.getJSONObject(i);
                    if (student.getBoolean("is_active")) {
                        String displayName = student.getString("full_name") + " (" + student.getString("username") + ")";
                        studentMap.put(displayName, student.getInt("user_id"));
                    }
                }
                return null;
            }

            @Override
            protected void done() {
                for (String name : studentMap.keySet()) {
                    studentCombo.addItem(name);
                }
            }
        };
        loadWorker.execute();

        int row = 0;
        addFormField(panel, gbc, row++, "Student *:", studentCombo);
        addFormField(panel, gbc, row++, "Total Fee *:", feeField);
        addFormField(panel, gbc, row++, "Paid Amount:", paidAmountField);
        addFormField(panel, gbc, row++, "Enrollment Date:", enrollDateField);

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton saveButton = new JButton("Enroll");
        JButton cancelButton = new JButton("Cancel");

        styleButton(saveButton, new Color(255, 152, 0));
        styleButton(cancelButton, new Color(158, 158, 158));

        saveButton.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                if (studentCombo.getSelectedItem() == null || feeField.getText().trim().isEmpty()) {
                    JOptionPane.showMessageDialog(dialog,
                        "Please fill all required fields",
                        "Validation Error",
                        JOptionPane.ERROR_MESSAGE);
                    return;
                }

                SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject jsonData = new JSONObject();
                        String selectedStudent = studentCombo.getSelectedItem().toString();
                        jsonData.put("student_id", studentMap.get(selectedStudent));
                        jsonData.put("batch_id", batchId);
                        jsonData.put("total_fee", Double.parseDouble(feeField.getText().trim()));
                        jsonData.put("paid_amount", Double.parseDouble(paidAmountField.getText().trim()));
                        jsonData.put("enrollment_date", enrollDateField.getText().trim());

                        HttpUtil.sendPost(
                            Config.API_BASE_URL + "/enrollments",
                            jsonData.toString(),
                            AuthService.getAuthToken()
                        );
                        return null;
                    }

                    @Override
                    protected void done() {
                        try {
                            get();
                            JOptionPane.showMessageDialog(dialog,
                                "Student enrolled successfully!",
                                "Success",
                                JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                        } catch (Exception ex) {
                            JOptionPane.showMessageDialog(dialog,
                                "Error: " + ex.getMessage(),
                                "Error",
                                JOptionPane.ERROR_MESSAGE);
                        }
                    }
                };
                worker.execute();
            }
        });

        cancelButton.addActionListener(e -> dialog.dispose());

        buttonPanel.add(saveButton);
        buttonPanel.add(cancelButton);

        gbc.gridx = 0;
        gbc.gridy = row;
        gbc.gridwidth = 2;
        panel.add(buttonPanel, gbc);

        dialog.add(new JScrollPane(panel));
        dialog.setVisible(true);
    }

    private void viewBatchStudents() {
        int selectedRow = batchTable.getSelectedRow();
        if (selectedRow == -1) {
            JOptionPane.showMessageDialog(this,
                "Please select a batch",
                "No Selection",
                JOptionPane.WARNING_MESSAGE);
            return;
        }

        int batchId = (int) tableModel.getValueAt(selectedRow, 0);
        String batchName = tableModel.getValueAt(selectedRow, 1).toString();

        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this),
            "Students in " + batchName, true);
        dialog.setSize(700, 400);
        dialog.setLocationRelativeTo(this);

        String[] columns = {"Name", "Email", "Phone", "Enrollment Date", "Status", "Total Fee", "Paid", "Pending"};
        DefaultTableModel studentTableModel = new DefaultTableModel(columns, 0);
        JTable table = new JTable(studentTableModel);
        table.setRowHeight(25);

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
                        JSONObject s = students.getJSONObject(i);
                        Object[] row = {
                            s.getString("full_name"),
                            s.getString("email"),
                            s.optString("phone", "N/A"),
                            s.getString("enrollment_date"),
                            s.getString("status"),
                            String.format("₹%.2f", s.getDouble("total_fee")),
                            String.format("₹%.2f", s.getDouble("paid_amount")),
                            String.format("₹%.2f", s.getDouble("pending_amount"))
                        };
                        studentTableModel.addRow(row);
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