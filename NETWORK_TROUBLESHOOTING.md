# Network Troubleshooting Guide

## QUIC Protocol Error

If you're seeing a `QUIC_PROTOCOL_ERROR` or `net::ERR_QUIC_PROTOCOL_ERROR`, this is a network-level issue that can occur due to various network configurations.

### What is QUIC?
QUIC (Quick UDP Internet Connections) is a modern network protocol that provides faster, more reliable connections. However, some networks may block or interfere with QUIC traffic.

### Common Causes and Solutions

#### 1. Corporate Firewalls or Network Restrictions
- **Cause**: Your organization's firewall may be blocking QUIC protocol
- **Solution**: 
  - Contact your IT department
  - Try accessing from a different network (mobile hotspot, home network)
  - Use a different browser

#### 2. VPN Connections
- **Cause**: VPN services may interfere with QUIC protocol
- **Solution**:
  - Disconnect from VPN temporarily
  - Try a different VPN server
  - Switch to a different VPN service

#### 3. Browser Extensions
- **Cause**: Ad blockers, privacy extensions, or security tools may block QUIC
- **Solution**:
  - Disable browser extensions temporarily
  - Add the site to your extension's whitelist
  - Try incognito/private browsing mode

#### 4. Network Configuration
- **Cause**: ISP or router settings may block QUIC
- **Solution**:
  - Restart your router
  - Check router settings for protocol restrictions
  - Contact your ISP

#### 5. Browser Issues
- **Cause**: Browser-specific QUIC implementation issues
- **Solution**:
  - Try a different browser (Chrome, Firefox, Safari, Edge)
  - Clear browser cache and cookies
  - Update your browser to the latest version

### Immediate Actions to Try

1. **Refresh the page** - Sometimes the error is temporary
2. **Switch networks** - Try mobile data instead of WiFi or vice versa
3. **Use a different browser** - Some browsers handle QUIC differently
4. **Disable VPN** - If you're using one
5. **Clear browser cache** - Remove stored network settings

### Technical Details

The app automatically retries failed requests with exponential backoff when QUIC errors occur. If the error persists after multiple retries, it's likely a network configuration issue that requires manual intervention.

### Still Having Issues?

If you continue to experience QUIC protocol errors:

1. Check if other websites work normally
2. Try accessing the app from a different device
3. Contact your network administrator if on a corporate network
4. Report the issue with details about your network setup

### Alternative Solutions

- **Mobile App**: Consider using the mobile app if available
- **Different Network**: Try accessing from a different location
- **Browser Settings**: Disable QUIC in browser settings (if available)

---

*This guide is designed to help you resolve common network issues. If problems persist, please contact support with details about your network configuration.* 