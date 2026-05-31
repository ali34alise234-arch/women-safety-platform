#!/bin/bash
# Emergency Alerts System - Pre-Deployment Verification Script
# Run this before deploying to production

echo "======================================================================"
echo "  Women Safety Platform - Emergency Alerts Pre-Deployment Check"
echo "======================================================================"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0
WARNINGS=0

# Function to check if file exists
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} File exists: $1"
    else
        echo -e "${RED}✗${NC} File missing: $1"
        ((ERRORS++))
    fi
}

# Function to check if environment variable is set
check_env() {
    if [ -z "${!1}" ]; then
        echo -e "${RED}✗${NC} Environment variable missing: $1"
        ((ERRORS++))
    else
        echo -e "${GREEN}✓${NC} Environment variable set: $1"
    fi
}

# Function to check configuration in file
check_config() {
    if grep -q "$2" "$1"; then
        echo -e "${GREEN}✓${NC} Configuration found in $1: $2"
    else
        echo -e "${YELLOW}⚠${NC} Configuration missing in $1: $2"
        ((WARNINGS++))
    fi
}

echo ""
echo "======== FRONTEND CHECKS ========"
echo ""

# Check frontend files
echo "1. Checking frontend files..."
check_file "frontend/src/services/emergencyService.js"
check_file "frontend/src/pages/SOSPage.jsx"
check_file "frontend/src/pages/ContactsPage.jsx"
check_file "frontend/.env"

echo ""
echo "2. Checking frontend environment variables..."
if [ -f "frontend/.env" ]; then
    export $(cat frontend/.env | xargs)
    check_env "VITE_EMAILJS_SERVICE_ID"
    check_env "VITE_EMAILJS_TEMPLATE_ID"
    check_env "VITE_EMAILJS_USER_ID"
    check_env "VITE_API_URL"
else
    echo -e "${RED}✗${NC} frontend/.env file not found"
    ((ERRORS++))
fi

echo ""
echo "3. Checking EmergencyService implementation..."
check_config "frontend/src/services/emergencyService.js" "sendEmergencyAlerts"
check_config "frontend/src/services/emergencyService.js" "canSendAlert"
check_config "frontend/src/services/emergencyService.js" "validateEmailJSConfig"

echo ""
echo "======== BACKEND CHECKS ========"
echo ""

# Check backend files
echo "1. Checking backend files..."
check_file "backend/apps/alerts/services.py"
check_file "backend/apps/alerts/views.py"
check_file "backend/apps/alerts/models.py"
check_file "backend/apps/contacts/models.py"
check_file "backend/apps/contacts/views.py"
check_file "backend/apps/contacts/serializers.py"

echo ""
echo "2. Checking backend AlertService implementation..."
check_config "backend/apps/alerts/services.py" "send_email_alert"
check_config "backend/apps/alerts/services.py" "get_user_contacts"
check_config "backend/apps/alerts/services.py" "log_event"

echo ""
echo "3. Checking database models..."
check_config "backend/apps/alerts/models.py" "class Alert"
check_config "backend/apps/alerts/models.py" "class EventLog"
check_config "backend/apps/contacts/models.py" "class EmergencyContact"

echo ""
echo "======== CONFIGURATION CHECKS ========"
echo ""

# Check for required settings
echo "1. Checking backend settings.py..."
if [ -f "backend/safety_platform/settings.py" ]; then
    check_config "backend/safety_platform/settings.py" "EMAIL_HOST"
    check_config "backend/safety_platform/settings.py" "EMAIL_HOST_USER"
    check_config "backend/safety_platform/settings.py" "EMAIL_HOST_PASSWORD"
else
    echo -e "${RED}✗${NC} settings.py not found"
    ((ERRORS++))
fi

echo ""
echo "======== DOCUMENTATION CHECKS ========"
echo ""

echo "1. Checking documentation files..."
check_file "EMERGENCY_ALERTS_README.md"
check_file "EMERGENCY_ALERTS_GUIDE.md"
check_file "EMAILJS_SETUP_GUIDE.md"
check_file "CODE_EXAMPLES.md"

echo ""
echo "======== TESTS ========"
echo ""

echo "1. Testing frontend build (if applicable)..."
if command -v npm &> /dev/null; then
    if [ -d "frontend" ]; then
        echo "   Checking npm dependencies..."
        if [ -d "frontend/node_modules" ]; then
            echo -e "${GREEN}✓${NC} npm dependencies installed"
        else
            echo -e "${YELLOW}⚠${NC} npm dependencies not installed. Run: npm install"
            ((WARNINGS++))
        fi
    fi
else
    echo -e "${YELLOW}⚠${NC} npm not found. Cannot check dependencies."
fi

echo ""
echo "2. Testing backend setup..."
if command -v python &> /dev/null; then
    if [ -f "backend/manage.py" ]; then
        echo -e "${GREEN}✓${NC} Django manage.py found"
    else
        echo -e "${RED}✗${NC} Django manage.py not found"
        ((ERRORS++))
    fi
else
    echo -e "${RED}✗${NC} Python not found"
    ((ERRORS++))
fi

echo ""
echo "======== INTEGRATION CHECKS ========"
echo ""

echo "1. Verifying API integration points..."
check_config "frontend/src/services/api.js" "contactsApi"
check_config "frontend/src/services/api.js" "alertApi"

echo ""
echo "2. Checking EmailJS initialization..."
check_config "frontend/src/services/emergencyService.js" "import emailjs"

echo ""
echo "======== DEPLOYMENT READINESS CHECKLIST ========"
echo ""

echo "Manual checks required:"
echo "☐ 1. EmailJS account created and configured"
echo "☐ 2. EmailJS Service ID verified"
echo "☐ 3. EmailJS Template ID verified"
echo "☐ 4. EmailJS Public Key (User ID) verified"
echo "☐ 5. Email template created in EmailJS with all required variables"
echo "☐ 6. Email credentials configured in backend .env"
echo "☐ 7. Database migrations run: python manage.py migrate"
echo "☐ 8. Static files collected: python manage.py collectstatic"
echo "☐ 9. Frontend built: npm run build"
echo "☐ 10. HTTPS enabled for production"
echo "☐ 11. CORS settings updated for production domain"
echo "☐ 12. Rate limiting configured on /api/alerts/sos/"
echo "☐ 13. Monitoring and logging set up"
echo "☐ 14. Tested with real emergency contacts"
echo "☐ 15. Tested on production environment"

echo ""
echo "======== TEST COMMANDS ========"
echo ""

echo "To test the system, use these commands:"
echo ""
echo "1. Test email delivery:"
echo "   curl -X POST http://localhost:8000/api/alerts/test/email/ \\"
echo "     -H \"Authorization: Bearer {token}\" \\"
echo "     -H \"Content-Type: application/json\" \\"
echo "     -d '{\"to\": \"test@example.com\"}'"
echo ""
echo "2. Trigger SOS alert:"
echo "   curl -X POST http://localhost:8000/api/alerts/sos/ \\"
echo "     -H \"Authorization: Bearer {token}\" \\"
echo "     -H \"Content-Type: application/json\" \\"
echo "     -d '{\"message\": \"Test alert\", \"location\": \"40.7128, -74.0060\", \"latitude\": 40.7128, \"longitude\": -74.0060}'"
echo ""

echo ""
echo "======== SUMMARY ========"
echo ""

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed!${NC}"
    echo "System is ready for deployment."
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠ Some warnings found, but no critical errors.${NC}"
    echo "Address warnings before deploying to production."
    echo ""
    echo "Errors: $ERRORS"
    echo "Warnings: $WARNINGS"
    exit 1
else
    echo -e "${RED}✗ Critical errors found!${NC}"
    echo "Please fix all errors before deploying."
    echo ""
    echo "Errors: $ERRORS"
    echo "Warnings: $WARNINGS"
    exit 2
fi
