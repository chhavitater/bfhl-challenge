const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const USER_ID = "chhavitater_13112005";   // replace with DOB format
const EMAIL = "ct6945@srmist.edu.in"; // replace
const ROLL = "RA2311026010724";          // replace

function isValidEdge(str) {
    str = str.trim();

    const regex = /^[A-Z]->[A-Z]$/;
    if (!regex.test(str)) return false;

    const [parent, child] = str.split("->");

    if (parent === child) return false;

    return true;
}

function buildNestedTree(node, graph) {
    const children = graph[node] || [];
    let obj = {};

    for (let child of children) {
        obj[child] = buildNestedTree(child, graph);
    }

    return obj;
}

function getDepth(node, graph) {
    const children = graph[node] || [];

    if (children.length === 0) return 1;

    let maxDepth = 0;

    for (let child of children) {
        maxDepth = Math.max(maxDepth, getDepth(child, graph));
    }

    return maxDepth + 1;
}

function detectCycle(node, graph, visited, recStack) {
    visited.add(node);
    recStack.add(node);

    const children = graph[node] || [];

    for (let child of children) {
        if (!visited.has(child)) {
            if (detectCycle(child, graph, visited, recStack)) return true;
        } else if (recStack.has(child)) {
            return true;
        }
    }

    recStack.delete(node);
    return false;
}

app.get("/", (req, res) => {
    res.send("BFHL API Running");
});

app.post("/bfhl", (req, res) => {
    try {
        const input = req.body.data || [];

        const invalid_entries = [];
        const duplicate_edges = [];

        const graph = {};
        const childParent = {};
        const seenEdges = new Set();

        for (let raw of input) {
            let edge = raw.trim();

            if (!isValidEdge(edge)) {
                invalid_entries.push(raw);
                continue;
            }

            if (seenEdges.has(edge)) {
                if (!duplicate_edges.includes(edge)) {
                    duplicate_edges.push(edge);
                }
                continue;
            }

            seenEdges.add(edge);

            const [parent, child] = edge.split("->");

            // multi-parent rule: first parent wins
            if (childParent[child]) continue;

            childParent[child] = parent;

            if (!graph[parent]) graph[parent] = [];
            if (!graph[child]) graph[child] = [];

            graph[parent].push(child);
        }

        const allNodes = new Set();

        for (let node in graph) allNodes.add(node);

        const visitedGlobal = new Set();
        const hierarchies = [];

        let total_trees = 0;
        let total_cycles = 0;
        let largest_tree_root = "";
        let maxDepth = 0;

        for (let node of allNodes) {
            if (visitedGlobal.has(node)) continue;

            // collect connected component
            let queue = [node];
            let component = new Set();

            while (queue.length > 0) {
                let curr = queue.shift();
                if (component.has(curr)) continue;

                component.add(curr);
                visitedGlobal.add(curr);

                const children = graph[curr] || [];
                for (let ch of children) queue.push(ch);

                for (let x in graph) {
                    if ((graph[x] || []).includes(curr)) queue.push(x);
                }
            }

            const compNodes = [...component];

            let roots = compNodes.filter(n => !childParent[n]);

            let root =
                roots.length > 0
                    ? roots.sort()[0]
                    : compNodes.sort()[0];

            // cycle detection
            let hasCycle = false;
            const visited = new Set();
            const recStack = new Set();

            for (let n of compNodes) {
                if (!visited.has(n)) {
                    if (detectCycle(n, graph, visited, recStack)) {
                        hasCycle = true;
                        break;
                    }
                }
            }

            if (hasCycle) {
                total_cycles++;

                hierarchies.push({
                    root: root,
                    tree: {},
                    has_cycle: true
                });
            } else {
                total_trees++;

                const tree = {};
                tree[root] = buildNestedTree(root, graph);

                const depth = getDepth(root, graph);

                if (
                    depth > maxDepth ||
                    (depth === maxDepth &&
                        (largest_tree_root === "" ||
                            root < largest_tree_root))
                ) {
                    maxDepth = depth;
                    largest_tree_root = root;
                }

                hierarchies.push({
                    root: root,
                    tree: tree,
                    depth: depth
                });
            }
        }

        res.json({
            user_id: USER_ID,
            email_id: EMAIL,
            college_roll_number: ROLL,
            hierarchies: hierarchies,
            invalid_entries: invalid_entries,
            duplicate_edges: duplicate_edges,
            summary: {
                total_trees: total_trees,
                total_cycles: total_cycles,
                largest_tree_root: largest_tree_root
            }
        });
    } catch (error) {
        res.status(500).json({
            is_success: false,
            message: "Server Error"
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Server running on port " + PORT);
});