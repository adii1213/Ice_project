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

public class PaymentPanel extends JPanel {
    private JTable paymentTable;
    private DefaultTableModel tableModel;
    private JButton addPaymentButton, viewPendingButton, refreshButton;
    private JTabbedPane tabbedPane;

    public PaymentPanel() {
        setLayout(new BorderLayout());
        setBackground(Color.WHITE);
        initComponents();
        loadPayments();
    }

    private void initComponents() {
        // Header Panel
        JPanel headerPanel = new JPanel(new BorderLayout());
        headerPanel.setBackground(Color.WHITE);
        headerPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 10, 20));

        JLabel titleLabel = new JLabel("Payment Management");
        titleLabel.setFont(new Font("Arial", Font.BOLD, 24));

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        buttonPanel.setOpaque(false);

        addPaymentButton = new JButton("Record Payment");
        viewPendingButton = new JButton("Pending Payments");
        refreshButton = new JButton("Refresh");

        styleButton(addPaymentButton, new Color(76, 175, 80));
        styleButton(viewPendingButton, new Color(255, 152, 0));
        styleButton(refreshButton, new Color(158, 158, 158));

        addPaymentButton.addActionListener(e -> showAddPaymentDialog());
        viewPendingButton.addActionListener(e -> showPendingPayments());
        refreshButton.addActionListener(e -> loadPayments());

        buttonPanel.add(addPaymentButton);
        buttonPanel.add(viewPendingButton);
        buttonPanel.add(refreshButton);

        headerPanel.add(titleLabel, BorderLayout.WEST);
        headerPanel.add(buttonPanel, BorderLayout.EAST);

        // Table
        String[] columns = {"Payment ID", "Student", "Course", "Batch", "Amount (₹)", "Payment Date", "Method", "Transaction ID", "Received By"};
        tableModel = new DefaultTableModel(columns, 0) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };

        paymentTable = new JTable(tableModel);
        paymentTable.setRowHeight(28);
        paymentTable.getTableHeader().setFont(new Font("Arial", Font.BOLD, 12));
        paymentTable.setFont(new Font("Arial", Font.PLAIN, 12));
        paymentTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);

        JScrollPane scrollPane = new JScrollPane(paymentTable);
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

    private void loadPayments() {
        tableModel.setRowCount(0);

        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/payments",
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("payments");
            }

            @Override
            protected void done() {
                try {
                    JSONArray payments = get();

                    for (int i = 0; i < payments.length(); i++) {
                        JSONObject payment = payments.getJSONObject(i);

                        Object[] row = {
                            payment.getInt("payment_id"),
                            payment.getString("student_name"),
                            payment.getString("course_name"),
                            payment.getString("batch_name"),
                            String.format("%.2f", payment.getDouble("amount")),
                            payment.getString("payment_date"),
                            payment.getString("payment_method").toUpperCase(),
                            payment.optString("transaction_id", "N/A"),
                            payment.getString("created_by_name")
                        };

                        tableModel.addRow(row);
                    }

                } catch (Exception e) {
                    JOptionPane.showMessageDialog(
                        PaymentPanel.this,
                        "Error loading payments: " + e.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE
                    );
                }
            }
        };

        worker.execute();
    }

    private void showAddPaymentDialog() {
        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this), "Record Payment", true);
        dialog.setSize(500, 450);
        dialog.setLocationRelativeTo(this);

        JPanel panel = new JPanel(new GridBagLayout());
        panel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        GridBagConstraints gbc = new GridBagConstraints();
        gbc.fill = GridBagConstraints.HORIZONTAL;
        gbc.insets = new Insets(8, 5, 8, 5);

        JComboBox<String> enrollmentCombo = new JComboBox<>();
        JTextField amountField = new JTextField(20);
        JTextField paymentDateField = new JTextField(java.time.LocalDate.now().toString(), 20);
        String[] methods = {"cash", "card", "online", "cheque"};
        JComboBox<String> methodCombo = new JComboBox<>(methods);
        JTextField transactionIdField = new JTextField(20);
        JTextArea remarksArea = new JTextArea(3, 20);
        remarksArea.setLineWrap(true);

        Map<String, Integer> enrollmentMap = new HashMap<>();

        // Load enrollments with pending amount
        SwingWorker<Void, Void> loadWorker = new SwingWorker<Void, Void>() {
            @Override
            protected Void doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/payments/pending",
                    AuthService.getAuthToken()
                );
                JSONArray pending = new JSONObject(response).getJSONArray("pending_payments");

                for (int i = 0; i < pending.length(); i++) {
                    JSONObject p = pending.getJSONObject(i);
                    String displayName = p.getString("student_name") + " - " +
                        p.getString("course_name") + " (Pending: ₹" +
                        String.format("%.2f", p.getDouble("pending_amount")) + ")";
                    enrollmentMap.put(displayName, p.getInt("enrollment_id"));
                }
                return null;
            }

            @Override
            protected void done() {
                for (String name : enrollmentMap.keySet()) {
                    enrollmentCombo.addItem(name);
                }
            }
        };
        loadWorker.execute();

        int row = 0;
        addFormField(panel, gbc, row++, "Enrollment *:", enrollmentCombo);
        addFormField(panel, gbc, row++, "Amount (₹) *:", amountField);
        addFormField(panel, gbc, row++, "Payment Date:", paymentDateField);
        addFormField(panel, gbc, row++, "Payment Method *:", methodCombo);
        addFormField(panel, gbc, row++, "Transaction ID:", transactionIdField);
        addFormField(panel, gbc, row++, "Remarks:", new JScrollPane(remarksArea));

        JPanel buttonPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
        JButton saveButton = new JButton("Record Payment");
        JButton cancelButton = new JButton("Cancel");

        styleButton(saveButton, new Color(76, 175, 80));
        styleButton(cancelButton, new Color(158, 158, 158));

        saveButton.addActionListener(new ActionListener() {
            @Override
            public void actionPerformed(ActionEvent e) {
                if (enrollmentCombo.getSelectedItem() == null || amountField.getText().trim().isEmpty()) {
                    JOptionPane.showMessageDialog(dialog,
                        "Please fill all required fields",
                        "Validation Error",
                        JOptionPane.ERROR_MESSAGE);
                    return;
                }

                try {
                    Double.parseDouble(amountField.getText().trim());
                } catch (NumberFormatException ex) {
                    JOptionPane.showMessageDialog(dialog,
                        "Amount must be a valid number",
                        "Validation Error",
                        JOptionPane.ERROR_MESSAGE);
                    return;
                }

                SwingWorker<Void, Void> worker = new SwingWorker<Void, Void>() {
                    @Override
                    protected Void doInBackground() throws Exception {
                        JSONObject jsonData = new JSONObject();
                        String selected = enrollmentCombo.getSelectedItem().toString();
                        jsonData.put("enrollment_id", enrollmentMap.get(selected));
                        jsonData.put("amount", Double.parseDouble(amountField.getText().trim()));
                        jsonData.put("payment_date", paymentDateField.getText().trim());
                        jsonData.put("payment_method", methodCombo.getSelectedItem().toString());
                        jsonData.put("transaction_id", transactionIdField.getText().trim());
                        jsonData.put("remarks", remarksArea.getText().trim());

                        HttpUtil.sendPost(
                            Config.API_BASE_URL + "/payments",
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
                                "Payment recorded successfully!",
                                "Success",
                                JOptionPane.INFORMATION_MESSAGE);
                            dialog.dispose();
                            loadPayments();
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

    private void showPendingPayments() {
        JDialog dialog = new JDialog((Frame) SwingUtilities.getWindowAncestor(this),
            "Pending Payments", true);
        dialog.setSize(800, 500);
        dialog.setLocationRelativeTo(this);

        String[] columns = {"Student", "Course", "Batch", "Total Fee", "Paid", "Pending", "Enrollment Date"};
        DefaultTableModel pendingModel = new DefaultTableModel(columns, 0);
        JTable table = new JTable(pendingModel);
        table.setRowHeight(25);
        table.getTableHeader().setFont(new Font("Arial", Font.BOLD, 12));

        SwingWorker<JSONArray, Void> worker = new SwingWorker<JSONArray, Void>() {
            @Override
            protected JSONArray doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/payments/pending",
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONArray("pending_payments");
            }

            @Override
            protected void done() {
                try {
                    JSONArray pending = get();
                    double totalPending = 0;

                    for (int i = 0; i < pending.length(); i++) {
                        JSONObject p = pending.getJSONObject(i);
                        double pendingAmt = p.getDouble("pending_amount");
                        totalPending += pendingAmt;

                        Object[] row = {
                            p.getString("student_name"),
                            p.getString("course_name"),
                            p.getString("batch_name"),
                            String.format("₹%.2f", p.getDouble("total_fee")),
                            String.format("₹%.2f", p.getDouble("paid_amount")),
                            String.format("₹%.2f", pendingAmt),
                            p.getString("enrollment_date")
                        };
                        pendingModel.addRow(row);
                    }

                    // Add total row
                    JPanel totalPanel = new JPanel(new FlowLayout(FlowLayout.RIGHT));
                    totalPanel.setBorder(BorderFactory.createEmptyBorder(10, 20, 10, 20));
                    JLabel totalLabel = new JLabel("Total Pending: ₹" + String.format("%.2f", totalPending));
                    totalLabel.setFont(new Font("Arial", Font.BOLD, 16));
                    totalLabel.setForeground(new Color(244, 67, 54));
                    totalPanel.add(totalLabel);
                    dialog.add(totalPanel, BorderLayout.SOUTH);

                } catch (Exception ex) {
                    JOptionPane.showMessageDialog(dialog,
                        "Error: " + ex.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE);
                }
            }
        };
        worker.execute();

        dialog.add(new JScrollPane(table), BorderLayout.CENTER);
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