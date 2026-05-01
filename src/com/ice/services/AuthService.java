package com.ice.services;

import com.ice.config.Config;
import com.ice.models.User;
import com.ice.utils.HttpUtil;
import org.json.JSONObject;

public class AuthService {
    private static String authToken = null;
    private static User currentUser = null;
    
    public static boolean login(String username, String password) {
        try {
            JSONObject jsonInput = new JSONObject();
            jsonInput.put("username", username);
            jsonInput.put("password", password);
            
            String response = HttpUtil.sendPost(
                Config.API_BASE_URL + "/login",
                jsonInput.toString(),
                null
            );
            
            JSONObject jsonResponse = new JSONObject(response);
            
            if (jsonResponse.has("token")) {
                authToken = jsonResponse.getString("token");
                
                JSONObject userObj = jsonResponse.getJSONObject("user");
                currentUser = new User();
                currentUser.setUserId(userObj.getInt("user_id"));
                currentUser.setUsername(userObj.getString("username"));
                currentUser.setEmail(userObj.getString("email"));
                currentUser.setRole(userObj.getString("role"));
                currentUser.setFullName(userObj.getString("full_name"));
                
                return true;
            }
            
            return false;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    public static void logout() {
        authToken = null;
        currentUser = null;
    }
    
    public static String getAuthToken() {
        return authToken;
    }
    
    public static User getCurrentUser() {
        return currentUser;
    }
    
    public static boolean isLoggedIn() {
        return authToken != null && currentUser != null;
    }
}