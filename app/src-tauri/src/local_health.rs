use std::io::{Read, Write};
use std::net::TcpStream;
use std::time::{Duration, Instant};

/// Only the fixed loopback health endpoint. No redirects, credentials or service startup.
pub fn probe_local_service() -> bool {
    check().unwrap_or(false)
}

fn check() -> std::io::Result<bool> {
    let deadline = Instant::now() + Duration::from_millis(900);
    let mut stream = TcpStream::connect_timeout(&([127, 0, 0, 1], 8787).into(), Duration::from_millis(500))?;
    stream.set_write_timeout(Some(Duration::from_millis(150)))?;
    // HTTP/1.0 and Connection: close keep the small JSON response unchunked.
    stream.write_all(b"GET /api/health HTTP/1.0\r\nHost: 127.0.0.1:8787\r\nConnection: close\r\n\r\n")?;
    let mut buf = [0; 8192];
    let mut used = 0;
    while used < buf.len() && Instant::now() < deadline {
        stream.set_read_timeout(Some(deadline.saturating_duration_since(Instant::now())))?;
        let n = stream.read(&mut buf[used..])?;
        if n == 0 {
            return Ok(is_ready(&buf[..used]));
        }
        used += n;
    }
    Ok(false)
}

fn is_ready(response: &[u8]) -> bool {
    let Ok(text) = std::str::from_utf8(response) else { return false };
    let Some((headers, body)) = text.split_once("\r\n\r\n") else { return false };
    if !headers.starts_with("HTTP/1.1 200 ") && !headers.starts_with("HTTP/1.0 200 ") {
        return false;
    }
    let Ok(data) = serde_json::from_str::<serde_json::Value>(body) else { return false };
    data["ok"] == true && data["version"].as_str().is_some_and(|v| !v.is_empty())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_accept_a_healthy_workspace() {
        let ok = "HTTP/1.1 200 OK\r\nConnection: close\r\n\r\n";
        let data = r#"{"ok":true,"version":"3.10.1"}"#;
        assert!(is_ready(format!("{ok}{data}").as_bytes()));
        assert!(!is_ready(format!("HTTP/1.1 302 Found\r\n\r\n{data}").as_bytes()));
        for body in ["", "<html>", r#"{"ok":true}"#, r#"{"ok":false,"version":"3"}"#] {
            assert!(!is_ready(format!("{ok}{body}").as_bytes()));
        }
    }
}
