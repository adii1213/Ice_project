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

public class StudentManagementPanel extends JPanel {
    private JTable studentTable;
    private DefaultTableModel tableModel;
    private JButton addButton, editButton, deleteButton, refreshButton;
    
    public StudentManagementPanel() {
        setLayout(new BorderLayout());
        setBackground(Color.WHITE);
        
        initComponents();
        loadStudents();
    }
    
    private void initComponents() {
        // Header Panel
        JPanel headerPanel = new JPanel(new BorderLayout());
        headerPanel.setBackground(Color.WHITE);
        headerPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 10, 20));
        
        JLabel titleLabel = new JLabel("Student Management");
        titleLabel.setFont(new Font("Arial", Font.BOLD, 24));
        
        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        buttonPanel.setOpaque(false);
        
        addButton = new JButton("Add Student");
        editButton = new JButton("Edit Student");
        deleteButton = new JButton("Delete Student");
        refreshButton = new JButton("Refresh");
        
        styleButton(addButton, new Color(76, 175, 80));
        styleButton(editButton, new Color(33, 150, 243));
        styleButton(deleteButton, new Color(244, 67, 54));
        styleButton(refreshButton, new Color(158, 158, 158));
        
        addButton.addActionListener(e -> showAddStudentDialog());
        editButton.addActionListener(e -> showEditStudentDialog());
        deleteButton.addActionListener(e -> deleteStudent());
        refreshButton.addActionListener(e -> loadStudents());
        
        buttonPanel.add(addButton);
        buttonPanel.add(editButton);
        buttonPanel.add(deleteButton);
        buttonPanel.add(refreshButton);
        
        headerPanel.add(titleLabel, BorderLayout.WEST);
        headerPanel.add(buttonPanel, BorderLayout.EAST);
        
        // Table
        String[] columns = {"ID", "Full Name", "Username", "Email", "Phone", "Gender", "Date of Birth", "Status"};
        tableModel = new DefaultTableModel(columns, 0) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };
        
        studentTable = new JTable(tableModel);
        studentTable.setRowHeight(25);
        studentTable.getTableHeader().setFont(new Font("Arial", Font.BOLD, 12));
        studentTable.setFont(new Font("Arial", Font.PLAIN, 12));
        studentTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
        
        JScrollPane scrollPane = new JScrollPane(studentTable);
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
    
    private void loadStudents() {
        tableModel.setRowCount(0);
        
        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/users?role=student",
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("users");
            }
            
            @Override
            protected void done() {
                try {
                    JSONArray students = get();
                    
                    for (int i = 0; i < students.length(); i++) {
                        JSONObject student = students.getJSONObject(i);
                        
                        Object[] row = {
                            student.getInt("user_id"),
                            student.getString("full_name"),
                            student.getString("username"),
                            student.getString("email"),
                            student.optString("phone", "N/A"),
                            student.optString("gender", "N/A"),
                            student.optString("date_of_birth", "N/A"),
                            student.getBoolean("is_active") ? "Active" : "Inactive"
                        };
                        
                        tableModel.addRow(row);
                    }
                    
                } catch (Exception e) {
                    JOptionPane.showMessageDialog(
                        StudentManagementPanel.this,
                        "Error loading students: " + e.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE
                    );
                }
            }
        };
        
        worker.execute();
    }
    
    private void showAddStudentDialog() {
        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Add Student", true);
        dialog.setSize(500, 600);
        dialog.setLocationRelativeTo(this);
        
        JPanel panel = new JPanel(new GridBagLayout());
        panel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));
        
        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(5, 5, 5, 5);
        
        // Form fields
        JTextField fullNameField = new JTextField(20);
        JTextField usernameField = new JTextField(20);
        JTextField emailField = new JTextField(20);
        JPasswordField passwordField = new JPasswordField(20);
        JTextField phoneField = new JTextField(20);
        JTextArea addressArea = new JTextArea(3, 20);
        JTextField dobField = new JTextField(20);
        String[] genders = {"Male", "Female", "Other"};
        JComboBox<String> genderCombo = new JComboBox<>(genders);
        
        // Add components
        int row = 0;
        
        addFormField(panel, gbc, row++, "Full Name:", fullNameField);
        addFormField(panel, gbc, row++, "Username:", usernameField);
        addFormField(panel, gbc, row++, "Email:", emailField);
        addFormField(panel, gbc, row++, "Password:", passwordField);
        addFormField(panel, gbc, row++, "Phone:", phoneField);
        addFormField(panel, gbc, row++, "Date of Birth (YYYY-MM-DD):", dobField);
        addFormField(panel, gbc, row++, "Gender:", genderCombo);
        addFormField(panel, gbc, row++, "Address:", new JScrollPane(addressArea));
        
        // Buttons
        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton saveButton = new JButton("Save");
        JButton cancelButton = new JButton("Cancel");
        
        styleButton(saveButton, new Color(76, 175, 80));
        styleButton(cancelButton, new Color(158, 158, 158));
        
        saveButton.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                // Validate
                if (fullNameField.getText().trim().isEmpty() || 
                    usernameField.getText().trim().isEmpty() ||
                    emailField.getText().trim().isEmpty() ||
                    passwordField.getPassword().length == 0) {
                    
                    JOptionPane.showMessageDialog(dialog, 
                        "Please fill all required fields", 
                        "Validation Error", 
                        JOptionPane.ERROR_MESSAGE);
                    return;
                }
                
                // Create student
                SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject jsonData = new JSONObject();
                        jsonData.put("full_name", fullNameField.getText().trim());
                        jsonData.put("username", usernameField.getText().trim());
                        jsonData.put("email", emailField.getText().trim());
                        jsonData.put("password", new String(passwordField.getPassword()));
                        jsonData.put("role", "student");
                        jsonData.put("phone", phoneField.getText().trim());
                        jsonData.put("date_of_birth", dobField.getText().trim());
                        jsonData.put("gender", genderCombo.getSelectedItem().toString());
                        jsonData.put("address", addressArea.getText().trim());
                        
                        HttpUtil.sendPost(
                            Config.API_BASE_URL + "/users",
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
                                "Student added successfully!", 
                                "Success", 
                                JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadStudents();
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
    
    private void showEditStudentDialog() {
        int selectedRow = studentTable.getSelectedRow();
        if (selectedRow == -1) {
            JOptionPane.showMessageDialog(this, 
                "Please select a student to edit", 
                "No Selection", 
                JOptionPane.WARNING_MESSAGE);
            return;
        }
        
        int userId = (int) tableModel.getValueAt(selectedRow, 0);
        
        // Similar to add dialog but pre-fill with existing data
        // Implementation similar to showAddStudentDialog()
        JOptionPane.showMessageDialog(this, "Edit functionality - Implementation similar to Add");
    }
    
    private void deleteStudent() {
        int selectedRow = studentTable.getSelectedRow();
        if (selectedRow == -1) {
            JOptionPane.showMessageDialog(this, 
                "Please select a student to delete", 
                "No Selection", 
                JOptionPane.WARNING_MESSAGE);
            return;
        }
        
        int userId = (int) tableModel.getValueAt(selectedRow, 0);
        String name = (String) tableModel.getValueAt(selectedRow, 1);
        
        int confirm = JOptionPane.showConfirmDialog(this,
            "Are you sure you want to deactivate student: " + name + "?",
            "Confirm Delete",
            JOptionPane.YES_NO_OPTION);
        
        if (confirm == JOptionPane.YES_OPTION) {
            SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
                @Override
                protected Void doInBackground() throws Exception {
                    HttpUtil.sendDelete(
                        Config.API_BASE_URL + "/users/" + userId,
                        AuthService.getAuthToken()
                    );
                    return null;
                }
                
                @Override
                protected void done() {
                    try {
                        get();
                        JOptionPane.showMessageDialog(StudentManagementPanel.this,
                            "Student deactivated successfully!",
                            "Success",
                            JOptionPane.INFORMATION_MESSAGE);
                        loadStudents();
                    } catch (Exception ex) {
                        JOptionPane.showMessageDialog(StudentManagementPanel.this,
                            "Error: " + ex.getMessage(),
                            "Error",
                            JOptionPane.ERROR_MESSAGE);
                    }
                }
            };
            
            worker.execute();
        }
    }
    
    private void addFormField(JPanel panel, GridBagConstraints gbc, int row, String label, Component field) {
        gbc.gridx = 0;
        gbc.gridy = row;
        gbc.gridwidth = 1;
        JLabel jLabel = new JLabel(label);
        jLabel.setFont(new Font("Arial", Font.PLAIN, 12));
        panel.add(jLabel, gbc);
        
        gbc.gridx = 1;
        panel.add(field, gbc);
    }
}