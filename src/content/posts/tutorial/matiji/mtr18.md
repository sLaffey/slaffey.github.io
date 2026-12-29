---
title: "码蹄周赛第 18 场（提高组）题解"
date: 2025-05-11
updated: 2025-06-08
category: tutorial
tags: ["data-structure", "graph", "math"]
description: "码蹄周赛第 18 场（提高组）题解，包含高维空间（多维 BFS）、输入法（Trie 前缀树）与序列异或三道题。"
---
## 高维空间

### 题目大意

给一个 $d$ 维空间，第 $i$ 个维度的尺度为 $a_i$。在这个空间中有 $n = \prod^d_{i=1} a_i$ 个点。定义两个点 $(p_1, p_2, \ldots, p_d)$ 和 $(q_1, q_2, \ldots, q_d)$ 是相邻的，当且仅当 $\sum^d_{i = 1} |p_i - q_i| = 1$。从 $(a_1, a_2, \ldots, a_d)$ 出发，每次只允许走相邻的点，且图中有一些点不可达，问走到 $(1, 1, \ldots, 1)$ 至少需要几步。

数据范围：$1 \leq d \leq 20, 1 \leq n \leq 10^5$。

### 解题思路

按照字典序将所有点编号，得到一张无向图，在这张图上 BFS 即可得到答案。

建边与否需要额外判断，详见代码。

### 参考代码

```cpp
#include <iostream>
#include <queue>
#include <cstring>
using namespace std;

const int MAXN = 1e5 + 10, MAXD = 21;
bool v[MAXN];
int a[MAXD], mul[MAXD];
int d, n = 1;

queue<int> q;
int dis[MAXN];

inline void bfs()
{
    memset(dis, 0x3f, sizeof dis);
    q.push(n);
    dis[n] = 0;
    while (!q.empty()) {
        int x = q.front();
        q.pop();
        for (int i = 1; i <= d; i++) {
            auto update = [&](const int &y) {
                if (y < 1 || y > n) return;
                if (!v[y] && dis[y] > dis[x] + 1) {
                    dis[y] = dis[x] + 1;
                    q.push(y);
                }
            };
            if ((x - 1) / mul[i] % a[i] != a[i] - 1) update(x + mul[i]);
            if ((x - 1) / mul[i] % a[i] != 0) update(x - mul[i]);
        }
    }
}

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    cin.tie(nullptr), cout.tie(nullptr);
    cin >> d;
    for (int i = 1; i <= d; i++) {
        cin >> a[i];
        n *= a[i];
    }

    mul[d] = 1;
    for (int i = d - 1; i >= 1; i--) {
        mul[i] = mul[i + 1] * a[i + 1];
    }
    mul[0] = n;

    string s;
    cin >> s;
    for (int i = 1; i <= n; i++) {
        v[i] = (s[i - 1] == '1');
    }

    bfs();

    cout << (dis[1] == 0x3f3f3f3f ? -1 : dis[1]) << endl;
    return 0;
}
```

## 输入法

### 题目大意

给一个包含 $n$ 个单词的词库，第 $i$ 个记作 $s_i$，保证只包含小写字母。

维护一个字符串，支持两种操作：

- 在字符串的最右边插入一个字母。
- 在字符串的最右边删去一个字母。

题目进行 $m$ 次操作，每次操作后，你需要输出词库中以当前字符串为前缀的单词数量。

数据范围：$1 \leq n, m \leq 10^5, 1 \leq \sum_{i=1}^n|s_i| \leq 10^6$。

### 解题思路

Trie 板子题，注意一下静态数组模拟指针进行动态开点即可。

### 参考代码

```cpp
#include <iostream>
using namespace std;

const int MAXS = 1e6 + 10, MAXN = 1e5 + 10;
int cnt[MAXS], Next[MAXS][30], tot = 1;
int pre[MAXS];

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    cin.tie(nullptr), cout.tie(nullptr);
    int n, m;
    cin >> n >> m;
    for (int i = 1; i <= n; i++) {
        string s;
        cin >> s;
        for (int i = 0, p = 1; i < s.length(); i++) {
            int c = s[i] - 'a';
            if (Next[p][c] == 0) {
                Next[p][c] = ++tot;
            }
            p = Next[p][c];
            cnt[p]++;
        }
    }
    pre[1] = 1;
    cnt[1] = n;

    int p = 1;
    while (m--) {
        int op;
        char c;
        cin >> op;
        if (op == 1) {
            cin >> c;
            int q = c - 'a';
            if (Next[p][q] == 0) {
                Next[p][q] = ++tot;
            }
            pre[Next[p][q]] = p;
            p = Next[p][q];
            cout << cnt[p] << '\n';
        }
        else if (op == 2) {
            p = pre[p];
            cout << cnt[p] << '\n';
        }
    }

    return 0;
}
```

## 序列异或

### 题目大意

给定两个长度为 $n$ 的整数序列 $a, b$。定义一个数 $x$ 是异或数当且仅当存在一个 $1 \sim n$ 的排列 $\pi$，使得对所有 $1 \leq i \leq n$，有 $a_i \oplus b_{\pi_i} = x$。求出所有异或数。

数据范围：$1 \leq n \leq 2000, 0 \leq a_i, b_i \leq 2^{30}$。

### 解题思路

先来考虑 $a, b$ 序列内部分别两两不同的情况。不难发现所有可能的异或数不会超过 $n^2$ 个。若我们枚举 $a_1$ 与序列 $b$ 中所有数异或的值，则这个范围还可以缩减到 $n$ 个。由于序列不重复，可以证明对单个 $x$ 也有唯一的合法排列 $\pi$。因此只需要对每个 $a_i$ 枚举其对应的 $b_i$，得到 $n^2$ 个可能的异或数，并统计其重复数量，最后重复 $n$ 个的即为答案。

若 $a, b$ 序列内部可能出现重复，此时对单个 $x$ 的合法排列不唯一，但由于题目不要求统计重复数字，只要去重再行统计即可。可以证明，若去重后 $a, b$ 长度不一致，则一定不存在异或数。

### 参考代码

```cpp
#include <iostream>
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

const int MAXN = 2e3 + 10;
int a[MAXN], ta, b[MAXN], tb, c[MAXN];
int n;
unordered_map<int, int> v;
int ans[MAXN], top;

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    cin.tie(nullptr), cout.tie(nullptr);
    cin >> n;
    c[0] = -1;
    for (int i = 1; i <= n; i++) {
        cin >> c[i];
    }
    sort(c + 1, c + n + 1);
    for (int i = 1; i <= n; i++) {
        if (c[i] != c[i - 1]) {
            a[++ta] = c[i];
        }
    }
    for (int i = 1; i <= n; i++) {
        cin >> c[i];
    }
    sort(c + 1, c + n + 1);
    for (int i = 1; i <= n; i++) {
        if (c[i] != c[i - 1]) {
            b[++tb] = c[i];
        }
    }
    if (ta != tb) {
        cout << 0 << endl;
        return 0;
    }
    n = ta;

    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++) {
            int t = a[i] ^ b[j];
            v[t]++;
            if (i == n && v[t] == n) {
                ans[++top] = t;
            }
        }
    }
    sort(ans + 1, ans + top + 1);
    cout << top << endl;
    for (int i = 1; i <= top; i++) {
        cout << ans[i] << endl;
    }
    return 0;
}
```

> 碎碎念：最近状态奇差……三道题明明都很简单但是一直卡到比赛快结束才做出来，唉唉
