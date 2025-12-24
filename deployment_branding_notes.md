# Play Store Deployment & Branding Notes

## Play Store Deployment
For the **Fuel Calculator** (and other projects):
1.  **Google Play Developer Account**: Requires a **one-time fee of $25 USD**.
2.  **Upload Process**:
    - Since the app is built with **Flask (Python)**, it is a web application.
    - To put it on the Play Store, you cannot upload the Python code directly.
    - **Method A (Wrapper):** Host the Flask app online (e.g., Render, PythonAnywhere, AWS) and use a tool like **Bubblewrap** or **Trusted Web Activity (TWA)** to wrap the website into an Android APK.
    - **Method B (Native):** Rewrite the frontend in a mobile framework like **Flutter** or **React Native**.

## Trademark / Branding
Plan to add a consistent "signature" to all projects:
- **Text**: "Created by Enoch Omari" or similar.
- **Locations**:
    - **Web Apps**: Footer section (sticky or static).
    - **Python Scripts**: Comment header and/or stylized print statement on startup.
