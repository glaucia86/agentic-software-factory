use std::io::{self, BufRead, Read};
use tauri::{
    webview::{NewWindowResponse, PageLoadEvent, PermissionResponse},
    Manager, Url, WebviewUrl, WebviewWindowBuilder,
};

// The Node launcher owns the server and passes one ephemeral URL over stdin.
// The project cannot supply a page, a command or a native capability.
fn endpoint(line: &str) -> Option<Url> {
    let url = Url::parse(line).ok()?;
    let token = url.fragment()?;
    let port = url.port()?;
    if port < 1024
        || token.len() != 56
        || !token.bytes().all(|b| b.is_ascii_hexdigit())
        || line != format!("http://127.0.0.1:{port}/#{token}")
    {
        return None;
    }
    Some(url)
}
fn same_page(start: &Url, request: &Url) -> bool {
    start == request
        || (request.fragment().is_none()
            && request.as_str() == format!("http://127.0.0.1:{}/", start.port().unwrap()))
}

fn main() {
    let check = std::env::args().nth(1).as_deref() == Some("--smoke");
    let mut line = String::new();
    let mut input = io::stdin().lock();
    let _ = input.by_ref().take(128).read_line(&mut line);
    let Some(start) = endpoint(line.trim_end()) else {
        eprintln!("Start from the Factory launcher with --desktop.");
        std::process::exit(2)
    };
    drop(input);
    let result = tauri::Builder::default()
        .setup(move |app| {
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                let mut byte = [0_u8; 1];
                let _ = io::stdin().read(&mut byte);
                handle.exit(0);
            });
            let mut window =
                WebviewWindowBuilder::new(app, "factory", WebviewUrl::External(start.clone()))
                    .title("Agentic Software Factory")
                    .inner_size(1360., 900.)
                    .min_inner_size(380., 480.)
                    .incognito(true)
                    .disable_drag_drop_handler()
                    .on_permission_request(|_, _| PermissionResponse::Deny)
                    .on_download(|_, _| false)
                    .on_new_window(|_, _| NewWindowResponse::Deny)
                    .on_navigation(move |url| same_page(&start, url));
            if check {
                window = window
                    .on_page_load(|window, payload| {
                        if payload.event() == PageLoadEvent::Finished {
                            if window.eval(include_str!("smoke.js")).is_err() {
                                window.app_handle().exit(3)
                            }
                        }
                    })
                    .on_document_title_changed(|window, title| {
                        if let Some(values) = title.strip_prefix("factory-check/") {
                            let data = values
                                .split('/')
                                .map(str::parse::<u32>)
                                .collect::<Result<Vec<_>, _>>();
                            if let Ok(numbers) = data {
                                if numbers.len() == 3 {
                                    println!(
                                        "Factory webview {} {} {}",
                                        numbers[0], numbers[1], numbers[2]
                                    );
                                    window.app_handle().exit(0);
                                    return;
                                }
                            }
                            window.app_handle().exit(4)
                        }
                    });
            }
            window.build()?;
            Ok(())
        })
        .run(tauri::generate_context!());
    if result.is_err() {
        eprintln!("Factory desktop unavailable. Check the system WebView.");
        std::process::exit(1)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn accepts_one_local_session_only() {
        let value = format!("http://127.0.0.1:4888/#{}", "a".repeat(56));
        let start = endpoint(&value).unwrap();
        for other in [
            value.replace("4888", "4999"),
            value.replace("127.0.0.1", "example.org"),
            value.replace("/#", "/other#"),
            value.replace("/#", "/?key=1#"),
            value.replace('a', "b"),
        ] {
            assert!(!same_page(&start, &Url::parse(&other).unwrap()));
        }
        assert!(same_page(&start, &start));
        assert!(endpoint("http://127.0.0.1:4888/").is_none());
        assert!(endpoint(&value.replace("127.0.0.1", "localhost")).is_none());
        assert!(endpoint(&value.replace("4888", "80")).is_none());
        assert!(endpoint(&value.replace("/#", "/other#")).is_none());
    }
}
