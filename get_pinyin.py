#!/usr/bin/env python3
"""
使用 pypinyin 获取 characters.json 中所有汉字的拼音
"""

import json
import subprocess
import sys
from pathlib import Path

def install_pypinyin():
    """安装 pypinyin 库"""
    try:
        import pypinyin
        print("✓ pypinyin 已安装")
        return True
    except ImportError:
        print("正在安装 pypinyin...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pypinyin"])
        print("✓ pypinyin 安装成功")
        return True

def get_pinyin(char):
    """获取汉字的拼音"""
    from pypinyin import lazy_pinyin
    # 使用带声调的拼音
    pinyin_list = lazy_pinyin(char, style="tone")
    return "".join(pinyin_list) if pinyin_list else ""

def main():
    # 安装依赖
    install_pypinyin()

    # 读取 characters.json
    json_path = Path(__file__).parent / "characters.json"
    print(f"\n读取 {json_path}...")

    with open(json_path, "r", encoding="utf-8") as f:
        characters = json.load(f)

    print(f"共 {len(characters)} 个生字")

    # 统计拼音缺失情况
    empty_pinyin_count = 0
    filled_count = 0

    # 遍历每个生字，获取拼音
    for char_data in characters:
        char = char_data["char"]
        current_pinyin = char_data.get("pinyin", "")

        # 如果拼音为空，使用 pypinyin 获取
        if not current_pinyin:
            new_pinyin = get_pinyin(char)
            if new_pinyin:
                char_data["pinyin"] = new_pinyin
                filled_count += 1
                print(f"  {char}: {new_pinyin} (已填充)")
            else:
                empty_pinyin_count += 1
                print(f"  {char}: 无法获取拼音")
        else:
            # 验证现有拼音是否正确
            new_pinyin = get_pinyin(char)
            if new_pinyin and new_pinyin != current_pinyin:
                print(f"  {char}: {current_pinyin} → {new_pinyin} (可能需要修正)")
                char_data["pinyin"] = new_pinyin
            elif new_pinyin:
                print(f"  {char}: {current_pinyin} ✓")

    # 统计结果
    print(f"\n处理完成:")
    print(f"  - 填充拼音: {filled_count} 个")
    print(f"  - 无法获取: {empty_pinyin_count} 个")

    # 备份原文件
    backup_path = json_path.with_suffix(".json.backup")
    print(f"\n备份原文件到 {backup_path}...")
    import shutil
    shutil.copy(json_path, backup_path)

    # 保存更新后的文件
    print(f"保存更新到 {json_path}...")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(characters, f, ensure_ascii=False, indent=2)

    print("✓ 完成!")

if __name__ == "__main__":
    main()
