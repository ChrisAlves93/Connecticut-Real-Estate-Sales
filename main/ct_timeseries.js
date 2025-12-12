function time_series(data, axis_key, title = "", xLabel = "", yLabel = "", margin = 50) {
    const axis = d3.select("#" + axis_key);
    const svgHeight = parseInt(axis.attr("height"));
    const svgWidth = parseInt(axis.attr("width"));
    const height = svgHeight - 2 * margin;
    const width = svgWidth - 2 * margin;

    axis.selectAll("*").remove();

    const parseDate   = d3.timeParse("%m/%d/%y");
    const monthFormat = d3.timeFormat("%Y-%m");
    const monthParse  = d3.timeParse("%Y-%m");

    const monthly = d3.rollup(
        data,
        v => ({
            count: v.length,
            avgSale: d3.mean(v, d => d.sale)
        }),
        d => {
            const dt = parseDate(d.dateRecordedRaw);
            if (!dt) return null;
            return monthFormat(dt);
        }
    );

    const series = Array.from(monthly, ([k, v]) => {
        if (k == null) return null;
        return {
            date: monthParse(k),
            count: v.count,
            avgSale: v.avgSale
        };
    }).filter(d => d && d.date)
      .sort((a, b) => a.date - b.date);

    if (series.length === 0) {
        return;
    }

    const x = d3.scaleTime()
        .domain(d3.extent(series, d => d.date))
        .range([margin, margin + width]);

    const yCount = d3.scaleLinear()
        .domain([0, d3.max(series, d => d.count)]).nice()
        .range([margin + height, margin]);

    const yAvg = d3.scaleLinear()
        .domain([0, d3.max(series, d => d.avgSale)]).nice()
        .range([margin + height, margin]);

    // Axes
    axis.append("g")
        .attr("transform", "translate(0," + (margin + height) + ")")
        .call(d3.axisBottom(x).ticks(8));

    axis.append("g")
        .attr("transform", "translate(" + margin + ",0)")
        .call(d3.axisLeft(yCount));

    axis.append("g")
        .attr("transform", "translate(" + (margin + width) + ",0)")
        .call(d3.axisRight(yAvg).ticks(6).tickFormat(d3.format("$.2s")));

    const lineCount = d3.line()
        .x(d => x(d.date))
        .y(d => yCount(d.count));

    const lineAvg = d3.line()
        .x(d => x(d.date))
        .y(d => yAvg(d.avgSale));

    axis.append("path")
        .datum(series)
        .attr("fill", "none")
        .attr("stroke", "#d62728")
        .attr("stroke-width", 1.5)
        .attr("d", lineCount);

    axis.append("path")
        .datum(series)
        .attr("fill", "none")
        .attr("stroke", "#2ca02c")
        .attr("stroke-width", 1.5)
        .attr("d", lineAvg);

    // Titles and labels
    axis.append("text")
        .attr("class", "chart-title")
        .attr("x", svgWidth / 2)
        .attr("y", margin / 2)
        .attr("text-anchor", "middle")
        .style("font-size", "16px")
        .text(title || "Sales Volume vs Average Prices Over Time");

    axis.append("text")
        .attr("class", "axis-label")
        .attr("x", svgWidth / 2)
        .attr("y", svgHeight - 10)
        .attr("text-anchor", "middle")
        .text(xLabel || "Month of Date Recorded");

    axis.append("text")
        .attr("class", "axis-label")
        .attr("x", -(margin + height / 2))
        .attr("y", 12)
        .attr("transform", "rotate(-90)")
        .attr("text-anchor", "middle")
        .text("Count of Sales");

    axis.append("text")
        .attr("class", "axis-label")
        .attr("x", -(margin + height / 2))
        .attr("y", svgWidth - 10)
        .attr("transform", "rotate(-90)")
        .attr("text-anchor", "middle")
        .text("Avg Sale Amount");

    const legend = axis.append("g")
        .attr("transform", "translate(" + (margin + 10) + "," + (margin + 10) + ")");

    legend.append("rect")
        .attr("width", 210)
        .attr("height", 40)
        .attr("fill", "white")
        .attr("opacity", 0.8)
        .attr("stroke", "#ccc");

    legend.append("line")
        .attr("x1", 10).attr("x2", 40)
        .attr("y1", 14).attr("y2", 14)
        .attr("stroke", "#d62728")
        .attr("stroke-width", 2);

    legend.append("text")
        .attr("x", 50)
        .attr("y", 18)
        .text("Count of Sale Amount");

    legend.append("line")
        .attr("x1", 10).attr("x2", 40)
        .attr("y1", 28).attr("y2", 28)
        .attr("stroke", "#2ca02c")
        .attr("stroke-width", 2);

    legend.append("text")
        .attr("x", 50)
        .attr("y", 32)
        .text("Average Sale Amount");
}
