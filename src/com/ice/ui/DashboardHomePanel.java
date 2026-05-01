package com.ice.ui;

import com.ice.config.Config;
import com.ice.services.AuthService;
import com.ice.utils.HttpUtil;
import org.json.JSONObject;

import javax.swing.*;
import java.awt.*;

public class DashboardHomePanel extends JPanel {
    
    public DashboardHomePanel() {
        setLayout(new BorderLayout());
        setBackground(Color.WHITE);
        
        initComponents();
    }
    
    private void initComponents() {
        JPanel headerPanel = new JPanel();
        headerPanel.setBackground(Color.WHITE);
        headerPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));
        
        JLabel titleLabel = new JLabel("Dashboard Overview");
        titleLabel.setFont(new Font("Arial", Font.BOLD, 24));
        headerPanel.add(titleLabel);
        
        add(headerPanel, BorderLayout.NORTH);
        
        // Stats Panel
        JPanel statsPanel = new JPanel();
        statsPanel.setLayout(new GridLayout(2, 4, 20, 20));
        statsPanel.setBackground(Color.WHITE);
        statsPanel.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));
        
        // Load stats
        loadStats(statsPanel);
        
        add(statsPanel, BorderLayout.CENTER);
    }
    
    private void loadStats(JPanel statsPanel) {
        SwingWorker<JSONObject, Void> worker = new SwingWorker<JSONObject, Void>() {
            @Override
            protected JSONObject doInBackground() throws Exception {
                String response = HttpUtil.sendGet(
                    Config.API_BASE_URL + "/dashboard/stats",
                    AuthService.getAuthToken()
                );
                return new JSONObject(response).getJSONObject("stats");
            }
            
            @Override
            protected void done() {
                try {
                    JSONObject stats = get();
                    
                    statsPanel.add(createStatCard("Total Students", 
                        String.valueOf(stats.getInt("total_students")), 
                        new Color(33, 150, 243)));
                    
                    statsPanel.add(createStatCard("Total Teachers", 
                        String.valueOf(stats.getInt("total_teachers")), 
                        new Color(76, 175, 80)));
                    
                    statsPanel.add(createStatCard("Total Courses", 
                        String.valueOf(stats.getInt("total_courses")), 
                        new Color(255, 193, 7)));
                    
                    statsPanel.add(createStatCard("Active Batches", 
                        String.valueOf(stats.getInt("active_batches")), 
                        new Color(156, 39, 176)));
                    
                    statsPanel.add(createStatCard("Total Revenue", 
                        "₹" + String.format("%.2f", stats.getDouble("total_revenue")), 
                        new Color(0, 150, 136)));
                    
                    statsPanel.add(createStatCard("Pending Payments", 
                        "₹" + String.format("%.2f", stats.getDouble("pending_payments")), 
                        new Color(244, 67, 54)));
                    
                    statsPanel.add(createStatCard("Recent Enrollments", 
                        String.valueOf(stats.getInt("recent_enrollments")), 
                        new Color(63, 81, 181)));
                    
                    statsPanel.add(createStatCard("Certificates Issued", 
                        String.valueOf(stats.getInt("certificates_issued")), 
                        new Color(121, 85, 72)));
                    
                    statsPanel.revalidate();
                    statsPanel.repaint();
                    
                } catch (Exception e) {
                    JOptionPane.showMessageDialog(
                        DashboardHomePanel.this,
                        "Error loading stats: " + e.getMessage(),
                        "Error",
                        JOptionPane.ERROR_MESSAGE
                    );
                }
            }
        };
        
        worker.execute();
    }
    
    private JPanel createStatCard(String title, String value, Color color) {
        JPanel card = new JPanel();
        card.setLayout(new BorderLayout());
        card.setBackground(color);
        card.setBorder(BorderFactory.createLineBorder(color.darker(), 2));
        
        JLabel titleLabel = new JLabel(title);
        titleLabel.setFont(new Font("Arial", Font.PLAIN, 14));
        titleLabel.setForeground(Color.WHITE);
        titleLabel.setHorizontalAlignment(SwingConstants.CENTER);
        titleLabel.setBorder(BorderFactory.createEmptyBorder(10, 10, 5, 10));
        
        JLabel valueLabel = new JLabel(value);
        valueLabel.setFont(new Font("Arial", Font.BOLD, 28));
        valueLabel.setForeground(Color.WHITE);
        valueLabel.setHorizontalAlignment(SwingConstants.CENTER);
        valueLabel.setBorder(BorderFactory.createEmptyBorder(5, 10, 10, 10));
        
        card.add(titleLabel, BorderLayout.NORTH);
        card.add(valueLabel, BorderLayout.CENTER);
        
        return card;
    }
}