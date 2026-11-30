# Tailscale subnet access

On `pulseflow-monitoring` (Amazon Linux 2023):

```sh
curl -fsSL https://tailscale.com/install.sh | sudo sh
sudo systemctl enable --now tailscaled
sudo tailscale up
echo 'net.ipv4.ip_forward = 1' | sudo tee /etc/sysctl.d/99-tailscale.conf
sudo sysctl -p /etc/sysctl.d/99-tailscale.conf
sudo tailscale set --advertise-routes=10.0.1.0/24
tailscale status
```

Complete the sign-in prompted by `tailscale up`. In the [Machines console](https://login.tailscale.com/admin/machines), open `pulseflow-monitoring` → **Edit route settings** → approve `10.0.1.0/24`. Permit access in the tailnet policy.

On Windows, install [Tailscale](https://tailscale.com/download/windows), sign in to the same tailnet and connect. Keep Exit Node disabled; subnet routes are accepted by default.

```powershell
tailscale status
Test-NetConnection 10.0.1.40 -Port 3000
Test-NetConnection 10.0.1.40 -Port 9090
Test-NetConnection 10.0.1.20 -Port 15672
```

Open `http://10.0.1.40:3000`, `http://10.0.1.40:9090` and `http://10.0.1.20:15672`. Private AWS and host firewall rules must allow the traffic; no public ingress is required.
