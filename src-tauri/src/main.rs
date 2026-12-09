// 桌面入口。windows 子系统下隐藏控制台窗口。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    yiqu_duanchang_lib::run()
}
