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

public class CourseManagementPanel extends JPanel {
    private JTable courseTable;
    private DefaultTableModel tableModel;
    private JButton addButton, editButton, refreshButton;
    private JTextField searchField;

    public CourseManagementPanel() {
        setLayout(new BorderLayout());
        setBackground(Color.WHITE);
        initComponents();
        loadCourses();
    }

    private void initComponents() {
        // Header Panel
        JPanel headerPanel = new JPanel(new BorderLayout());
        headerPanel.setBackground(Color.WHITE);
        headerPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 10, 20));

        JLabel titleLabel = new JLabel("Course Management");
        titleLabel.setFont(new Font("Arial", Font.BOLD, 24));

        // Search Panel
        JPanel searchPanel = new JPanel(new FlowLayout(FlowLayout.CENTER));
        searchPanel.setOpaque(false);
        searchField = new JTextField(20);
        searchField.setFont(new Font("Arial", Font.PLAIN, 14));
        JButton searchButton = new JButton("Search");
        styleButton(searchButton, new Color(33, 150, 243));
        searchButton.addActionListener(e -> searchCourses());
        searchPanel.add(new JLabel("Search: "));
        searchPanel.add(searchField);
        searchPanel.add(searchButton);

        // Button Panel
        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        buttonPanel.setOpaque(false);

        addButton = new JButton("Add Course");
        editButton = new JButton("Edit Course");
        refreshButton = new JButton("Refresh");

        styleButton(addButton, new Color(76, 175, 80));
        styleButton(editButton, new Color(33, 150, 243));
        styleButton(refreshButton, new Color(158, 158, 158));

        addButton.addActionListener(e -> showAddCourseDialog());
        editButton.addActionListener(e -> showEditCourseDialog());
        refreshButton.addActionListener(e -> loadCourses());

        buttonPanel.add(addButton);
        buttonPanel.add(editButton);
        buttonPanel.add(refreshButton);

        headerPanel.add(titleLabel, BorderLayout.WEST);
        headerPanel.add(searchPanel, BorderLayout.CENTER);
        headerPanel.add(buttonPanel, BorderLayout.EAST);

        // Table
        String[] columns = {"ID", "Course Code", "Course Name", "Description", "Duration (Months)", "Fee (₹)", "Status"};
        tableModel = new DefaultTableModel(columns, 0) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };

        courseTable = new JTable(tableModel);
        courseTable.setRowHeight(28);
        courseTable.getTableHeader().setFont(new Font("Arial", Font.BOLD, 12));
        courseTable.setFont(new Font("Arial", Font.PLAIN, 12));
        courseTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        courseTable.getColumnModel().getColumn(3).setPreferredWidth(200);

        JScrollPane scrollPane = new JScrollPane(courseTable);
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

    private void loadCourses() {
        tableModel.setRowCount(0);

        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/courses",
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("courses");
            }

            @Override
            protected void done() {
                try {
                    JSONArray courses = get();

                    for (int i = 0; i < courses.length(); i++) {
                        JSONObject course = courses.getJSONObject(i);

                        Object[] row = {
                            course.getInt("course_id"),
                            course.getString("course_code"),
                            course.getString("course_name"),
                            course.optString("description", "N/A"),
                            course.getInt("duration_months"),
                            String.format("%.2f", course.getDouble("fee")),
                            course.getBoolean("is_active") ? "Active" : "Inactive"
                        };

                        tableModel.addRow(row);
                    }

                } catch (Exception e) {
                    JOptionPane.showMessageDialog(
                        CourseManagementPanel.this,
                        "Error loading courses: " + e.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE
                    );
                }
            }
        };

        worker.execute();
    }

    private void searchCourses() {
        String searchText = searchField.getText().trim().toLowerCase();
        if (searchText.isEmpty()) {
            loadCourses();
            return;
        }

        for (int i = tableModel.getRowCount() - 1; i >= 0; i--) {
            String courseName = tableModel.getValueAt(i, 2).toString().toLowerCase();
            String courseCode = tableModel.getValueAt(i, 1).toString().toLowerCase();
            if (!courseName.contains(searchText) && !courseCode.contains(searchText)) {
                tableModel.removeRow(i);
            }
        }
    }

    private void showAddCourseDialog() {
        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Add Course", true);
        dialog.setSize(500, 450);
        dialog.setLocationRelativeTo(this);

        JPanel panel = new JPanel(new GridBagLayout());
        panel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(8, 5, 8, 5);

        JTextField courseCodeField = new JTextField(20);
        JTextField courseNameField = new JTextField(20);
        JTextArea descriptionArea = new JTextArea(3, 20);
        descriptionArea.setLineWrap(true);
        descriptionArea.setWrapStyleWord(true);
        JTextField durationField = new JTextField(20);
        JTextField feeField = new JTextField(20);

        int row = 0;
        addFormField(panel, gbc, row++, "Course Code *:", courseCodeField);
        addFormField(panel, gbc, row++, "Course Name *:", courseNameField);
        addFormField(panel, gbc, row++, "Description:", new JScrollPane(descriptionArea));
        addFormField(panel, gbc, row++, "Duration (Months) *:", durationField);
        addFormField(panel, gbc, row++, "Fee (₹) *:", feeField);

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton saveButton = new JButton("Save Course");
        JButton cancelButton = new JButton("Cancel");

        styleButton(saveButton, new Color(76, 175, 80));
        styleButton(cancelButton, new Color(158, 158, 158));

        saveButton.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                if (courseCodeField.getText().trim().isEmpty() ||
                    courseNameField.getText().trim().isEmpty() ||
                    durationField.getText().trim().isEmpty() ||
                    feeField.getText().trim().isEmpty()) {
                    JOptionPane.showMessageDialog(dialog,
                        "Please fill all required fields (*)",
                        "Validation Error",
                        JOptionPane.ERROR_MESSAGE);
                    return;
                }

                try {
                    Integer.parseInt(durationField.getText().trim());
                    Double.parseDouble(feeField.getText().trim());
                } catch (NumberFormatException ex) {
                    JOptionPane.showMessageDialog(dialog,
                        "Duration must be a number and Fee must be a valid amount",
                        "Validation Error",
                        JOptionPane.ERROR_MESSAGE);
                    return;
                }

                SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject jsonData = new JSONObject();
                        jsonData.put("course_code", courseCodeField.getText().trim());
                        jsonData.put("course_name", courseNameField.getText().trim());
                        jsonData.put("description", descriptionArea.getText().trim());
                        jsonData.put("duration_months", Integer.parseInt(durationField.getText().trim()));
                        jsonData.put("fee", Double.parseDouble(feeField.getText().trim()));

                        HttpUtil.sendPost(
                            Config.API_BASE_URL + "/courses",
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
                                "Course added successfully!",
                                "Success",
                                JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadCourses();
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

    private void showEditCourseDialog() {
        int selectedRow = courseTable.getSelectedRow();
        if (selectedRow == -1) {
            JOptionPane.showMessageDialog(this,
                "Please select a course to edit",
                "No Selection",
                JOptionPane.WARNING_MESSAGE);
            return;
        }

        int courseId = (int) tableModel.getValueAt(selectedRow, 0);
        String currentCode = tableModel.getValueAt(selectedRow, 1).toString();
        String currentName = tableModel.getValueAt(selectedRow, 2).toString();
        String currentDesc = tableModel.getValueAt(selectedRow, 3).toString();
        String currentDuration = tableModel.getValueAt(selectedRow, 4).toString();
        String currentFee = tableModel.getValueAt(selectedRow, 5).toString();

        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Edit Course", true);
        dialog.setSize(500, 450);
        dialog.setLocationRelativeTo(this);

        JPanel panel = new JPanel(new GridBagLayout());
        panel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(8, 5, 8, 5);

        JTextField courseCodeField = new JTextField(currentCode, 20);
        JTextField courseNameField = new JTextField(currentName, 20);
        JTextArea descriptionArea = new JTextArea(currentDesc, 3, 20);
        descriptionArea.setLineWrap(true);
        descriptionArea.setWrapStyleWord(true);
        JTextField durationField = new JTextField(currentDuration, 20);
        JTextField feeField = new JTextField(currentFee, 20);

        int row = 0;
        addFormField(panel, gbc, row++, "Course Code *:", courseCodeField);
        addFormField(panel, gbc, row++, "Course Name *:", courseNameField);
        addFormField(panel, gbc, row++, "Description:", new JScrollPane(descriptionArea));
        addFormField(panel, gbc, row++, "Duration (Months) *:", durationField);
        addFormField(panel, gbc, row++, "Fee (₹) *:", feeField);

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton saveButton = new JButton("Update Course");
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
                        jsonData.put("course_code", courseCodeField.getText().trim());
                        jsonData.put("course_name", courseNameField.getText().trim());
                        jsonData.put("description", descriptionArea.getText().trim());
                        jsonData.put("duration_months", Integer.parseInt(durationField.getText().trim()));
                        jsonData.put("fee", Double.parseDouble(feeField.getText().trim()));

                        HttpUtil.sendPut(
                            Config.API_BASE_URL + "/courses/" + courseId,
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
                                "Course updated successfully!",
                                "Success",
                                JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadCourses();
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