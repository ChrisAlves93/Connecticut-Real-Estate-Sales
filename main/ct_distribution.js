// Bottom left: assessed vs sale scatterplot with simple outlier coloring
function scatter_plot(data, svgId) {
    const svg = d3.select("#" + svgId);
    const svgWidth = parseInt(svg.attr("width"));
    const svgHeight = parseInt(svg.attr("height"));
    const margin = { top: 40, right: 20, bottom: 50, left: 70 };
    const width = svgWidth - margin.left - margin.right;
    const height = svgHeight - margin.top - margin.bottom;

    svg.selectAll("*").remove();

    const g = svg.append("g")
        .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    const valuesRaw = data.filter(d =>
        isFinite(d.assessed) &&
        isFinite(d.sale) &&
        d.assessed > 0 &&
        d.sale > 0
    );

    let values = valuesRaw;

    const maxScatterPoints = 8000;
    if (values.length > maxScatterPoints) {
        const step = Math.ceil(values.length / maxScatterPoints);
        values = values.filter((d, i) => i % step === 0);
    }

    if (values.length === 0) return;

    const ratioValues = values
        .map(d => d.ratio)
        .filter(v => isFinite(v));

    let upperFence = Infinity;
    if (ratioValues.length > 4) {
        const q1 = d3.quantile(ratioValues, 0.25);
        const q3 = d3.quantile(ratioValues, 0.75);
        const iqr = q3 - q1;
        upperFence = q3 + 1.5 * iqr;
    }

    const x = d3.scaleLinear()
        .domain(d3.extent(values, d => d.assessed)).nice()
        .range([0, width]);

    const y = d3.scaleLinear()
        .domain(d3.extent(values, d => d.sale)).nice()
        .range([height, 0]);

    const xAxis = d3.axisBottom(x).ticks(6).tickFormat(d3.format("$.2s"));
    const yAxis = d3.axisLeft(y).ticks(6).tickFormat(d3.format("$.2s"));

    g.append("g")
        .attr("transform", "translate(0," + height + ")")
        .call(xAxis);

    g.append("g")
        .call(yAxis);

    g.selectAll("circle.point")
        .data(values)
        .enter()
        .append("circle")
        .attr("class", "point")
        .attr("cx", d => x(d.assessed))
        .attr("cy", d => y(d.sale))
        .attr("r", 3)
        .attr("fill", d => (d.ratio && d.ratio > upperFence) ? "#d62728" : "#1f77b4")
        .attr("fill-opacity", 0.6);

    svg.append("text")
        .attr("class", "chart-title")
        .attr("x", svgWidth / 2)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .style("font-size", "16px")
        .text("Assessed vs Sale Amount Scatterplot");

    svg.append("text")
        .attr("class", "axis-label")
        .attr("x", svgWidth / 2)
        .attr("y", svgHeight - 10)
        .attr("text-anchor", "middle")
        .text("Assessed Value");

    svg.append("text")
        .attr("class", "axis-label")
        .attr("x", -(margin.top + height / 2))
        .attr("y", 20)
        .attr("transform", "rotate(-90)")
        .attr("text-anchor", "middle")
        .text("Sale Amount");
}

function bubble_towns(data, svgId) {
    const svg = d3.select("#" + svgId);
    const svgWidth = parseInt(svg.attr("width"));
    const svgHeight = parseInt(svg.attr("height"));
    const margin = { top: 40, right: 20, bottom: 50, left: 70 };
    const width = svgWidth - margin.left - margin.right;
    const height = svgHeight - margin.top - margin.bottom;

    svg.selectAll("*").remove();

    const g = svg.append("g")
        .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    const byTown = d3.rollup(
        data.filter(d => isFinite(d.sale) && d.sale > 0),
        v => ({
            totalSale: d3.sum(v, d => d.sale),
            avgSale: d3.mean(v, d => d.sale),
            count: v.length,
            town: v[0].town
        }),
        d => d.townKey
    );

    // keep the townKey in the objects for highlighting
    let towns = Array.from(byTown, ([townKey, stats]) => ({
        townKey: townKey,
        totalSale: stats.totalSale,
        avgSale: stats.avgSale,
        count: stats.count,
        town: stats.town
    }));

    towns.sort((a, b) => b.totalSale - a.totalSale);
    towns = towns.slice(0, 30);

    if (towns.length === 0) return;

    const x = d3.scaleLinear()
        .domain([0, d3.max(towns, d => d.totalSale)]).nice()
        .range([0, width]);

    const y = d3.scaleLinear()
        .domain([0, d3.max(towns, d => d.avgSale)]).nice()
        .range([height, 0]);

    const r = d3.scaleSqrt()
        .domain([0, d3.max(towns, d => d.count)])
        .range([4, 30]);

    const xAxis = d3.axisBottom(x).ticks(6).tickFormat(d3.format("$.2s"));
    const yAxis = d3.axisLeft(y).ticks(6).tickFormat(d3.format("$.2s"));

    g.append("g")
        .attr("transform", "translate(0," + height + ")")
        .call(xAxis);

    g.append("g")
        .call(yAxis);

    const node = g.selectAll("g.town")
        .data(towns)
        .enter()
        .append("g")
        .attr("class", "town")
        .attr("transform", d => "translate(" + x(d.totalSale) + "," + y(d.avgSale) + ")")
        .on("mouseenter", (event, d) => {
            if (typeof highlightTownKey === "function" && d.townKey) {
                highlightTownKey(d.townKey);
            }
        })
        .on("mouseleave", (event, d) => {
            if (typeof clearHighlightTown === "function") {
                clearHighlightTown();
            }
        });

    node.append("circle")
        .attr("r", d => r(d.count))
        .attr("fill", "#1f77b4")
        .attr("fill-opacity", 0.6)
        .attr("stroke", "#004b87")
        .attr("stroke-width", 1);

    node.append("text")
        .text(d => d.town)
        .attr("text-anchor", "middle")
        .attr("dy", "0.35em")
        .style("font-size", "10px")
        .style("pointer-events", "none");

    svg.append("text")
        .attr("class", "chart-title")
        .attr("x", svgWidth / 2)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .style("font-size", "16px")
        .text("Most Profitable Towns");

    svg.append("text")
        .attr("class", "axis-label")
        .attr("x", svgWidth / 2)
        .attr("y", svgHeight - 10)
        .attr("text-anchor", "middle")
        .text("Sale Amount");

    svg.append("text")
        .attr("class", "axis-label")
        .attr("x", -(margin.top + height / 2))
        .attr("y", 20)
        .attr("transform", "rotate(-90)")
        .attr("text-anchor", "middle")
        .text("Average Sale Amount");
}