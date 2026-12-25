# 九九ドッカン！

九九に答えて、ふわふわのスミモンの大群をふきとばす3Dゲームです。

あそぶ： https://iamochiai-collab.github.io/KUKU-DOKKAN/

- むずかしさは4段階（やさしい・ふつう・むずかしい・おに）
- 早く答えるほど、たくさんたおせます
- 地図を1のだんから9のだんまで進み、★3つ（まちがいなし）で次のだんへ進めます。まちがえた問題は、少しあとにもう一度出ます
- ぜんぶのだんで★3つとると「むげんモード」がひらきます
- きろくは、遊んだ端末の中だけに残ります

## ファイル

- `index.html` 画面 ／ `game.js` ゲーム本体 ／ `models.js` 3Dモデル
- `bg0〜3.jpg` `ground0〜3.jpg` 背景と地面
- `make/` モデルと背景を作る Python（Blender の bpy を使用）

3D表示に [three.js](https://threejs.org/)（MIT License）を使っています。
