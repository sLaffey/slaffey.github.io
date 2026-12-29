---
title: "码蹄周赛第 15 场（入门组）题解"
date: 2025-04-14
updated: 2025-06-08
category: tutorial
tags: ["data-structure", "dp", "geometry"]
description: "码蹄周赛第 15 场（入门组）题解，包含一串七、简单最短路（并查集维护前三小边）与吉吉餐厅（滚动数组 DP）三道题。"
---
## 一串七

### 题目大意

给出平面上 $n$ 个不重合的点和一个整数 $k$，求能穿过至少 $k$ 个点的直线的个数。

### 解题思路

暴力枚举即可，注意去重。

具体来说，枚举前两个点以确定直线，并枚举第三个点统计在这条直线上的点的个数。时间复杂度 $O(n^3)$。

### 参考代码

```cpp
#include <iostream>
using namespace std;

const int MAXN = 410;
int n, m;
long long x[MAXN], y[MAXN];

inline bool isLine(const int &i, const int &j, const int &k)
{
    return abs((x[i] - x[j]) * (y[j] - y[k])) == abs((x[j] - x[k]) * (y[i] - y[j]));
}

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    cin >> n >> m;
    for (int i = 1; i <= n; i++) {
        cin >> x[i] >> y[i];
    }
    if (m == 1) {
        cout << -1 << endl;
        return 0;
    }

    int ans = 0;
    for (int i = 1; i <= n; i++) {
        for (int j = i + 1; j <= n; j++) {
            int cnt = 2;
            bool flag = true;
            for (int k = 1; k < j; k++) {
                if (k == i) continue;
                if (isLine(i, j, k)) {
                    flag = false;
                }
            }
            if (!flag) continue;
            for (int k = j + 1; k <= n; k++) {
                if (isLine(i, j, k)) {
                    cnt++;
                }
            }
            if (cnt >= m) ans++;
        }
    }

    cout << ans << endl;
    return 0;
}
```

## 简单最短路

### 题目大意

给一张无向图 $G$，定义一条长度大于等于 $3$ 的路径 $P$ 的代价为 $w(P) = \min \limits _{x, y, z \in P}\{w(x)w(y)+w(x)w(z)+w(y)w(z)\}$，其中 $P$ 表示路径上所有边的集合，$w(x)$ 表示边 $x$ 的权值。题中路径不一定为简单路径。

$q$ 组询问两点 $A, B$ 间路径的最小代价。若不存在符合条件的路径，则输出 $-1$。

数据范围：$1 \leq n \leq 10^5, 1 \leq m \leq 2 \times 10^5, 1 \leq q \leq 10^5, 1\leq w \leq 10^5$。

### 解题思路

要最小化路径的代价，只需要最小化路径中权值最小的三条边的权值即可。既然不要求为简单路径，那么在同一连通块内任意两点间必定存在可以经过该连通块内所有边的路径。因此，只需要用并查集维护连通块中权值最小的三条边的权值，即可高效回答询问。

理论复杂度 $O((n + q)\log n)$。

### 参考代码

```cpp
#include <iostream>
#include <cstring>
using namespace std;

const int MAXN = 1e5 + 10, MAXM = 2e5 + 10;

int fa[MAXN];

inline int Find(int x)
{
    while (fa[x] != x) {
        x = fa[x] = fa[fa[x]];
    }
    return x;
}

struct Triad {
    long long a, b, c;

    void update(const int &x)
    {
        if (x < c) c = x;
        if (a > c) swap(a, c);
        if (b > c) swap(b, c);
    }

    void update(const Triad &x)
    {
        update(x.a);
        update(x.b);
        update(x.c);
    }
} we[MAXN];

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    int n, m;
    cin >> n >> m;
    for (int i = 1; i <= n; i++) {
        fa[i] = i;
    }
    memset(we, 0x3f, sizeof we);
    for (int i = 1; i <= m; i++) {
        int u, v, w;
        cin >> u >> v >> w;
        u = Find(u), v = Find(v);
        fa[v] = u;
        if (u != v) we[u].update(we[v]);
        we[u].update(w);
        w ++;
    }
    int q;
    cin >> q;
    while (q--) {
        int a, b;
        cin >> a >> b;
        a = Find(a), b = Find(b);
        if (a != b || we[a].c == 0x3f3f3f3f) {
            cout << -1 << '\n';
        }
        else {
            cout << we[a].a * we[a].b + we[a].a * we[a].c + we[a].b * we[a].c << '\n';
        }
    }
    return 0;
}
```

## 吉吉餐厅

### 题目大意

有 $N$ 个厨师和 $N/2$ 个灶台（$N$ 为偶数），每个灶台需要分配一个厨师长和一个副厨师长。每个厨师当厨师长时所需要的薪资 $a_i$ 和当副厨师长时所需要的薪资 $b_i$ 不同，且前者总大于后者。一个灶台的厨师长年龄必须大于副厨师长年龄。

现按照年龄从小到大的顺序给出每个厨师要求的薪资，最小化总薪资并输出它的值。

数据范围：$2 \leq N \leq 10^4, 1 \leq b_i < a_i \leq 10^5$。

### 解题思路

考虑 DP。令 $w_i = a_i - b_i$，则原问题等同于在这 $N$ 个数中按上述规则选出 $N/2$ 个并最小化其总和。

考虑按年龄从大到小依次决定是否选择。建立 DP 数组 $f_{i, j}$ 表示第 $i$ 个数及以后的数中选的数和没选的数的差值为 $j$ 时总和的最小值。如此考虑是因为我们实际上不关心选了多少个数没选多少个数，只要差值大于 $0$，当前的数就可以不选，反之则必须选。

考虑当前的数选或不选，得到状态转移方程：

$$
\begin{aligned}
&f_{i, j} = \min\{ f_{i + 1, j + 1}, f_{i + 1, j - 1} + w_i\} \ (j > 0) \\
&f_{i, 0} = f_{i + 1, j + 1}
\end{aligned}
$$

初始化均为正无穷。

由于空间复杂度 $O(N^2)$ 难以接受，采用滚动数组优化。时间复杂度虽然也为 $O(N^2)$，但由于常数较小可以通过。

### 参考代码

```cpp
#include <iostream>
#include <algorithm>
#include <cstring>
using namespace std;

const int MAXN = 1e4 + 10;
int w[MAXN];
int f[2][MAXN >> 1];

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    int n;
    cin >> n;
    int ans = 0;
    for (int i = 1; i <= n; i++) {
        int a, b;
        cin >> a >> b;
        ans += b;
        w[i] = a - b;
    }
    memset(f, 0x3f, sizeof f);
    int p = 0;
    f[0][0] = 0;
    for (int i = n; i >= 1; i--) {
        p ^= 1;
        f[p][0] = f[p ^ 1][1];
        for (int j = 1; j <= min(n - i + 1, n >> 1); j++) {
            f[p][j] = min(f[p ^ 1][j - 1] + w[i], f[p ^ 1][j + 1]);
        }
    }
    cout << ans + f[p][0] << endl;
    return 0;
}
```
