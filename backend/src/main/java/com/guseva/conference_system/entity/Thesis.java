package com.guseva.conference_system.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.util.Objects;

/**
 * Тезисы работы
 */
@Embeddable
public class Thesis {

    @Column(name = "novelty", nullable = false, columnDefinition = "TEXT")
    private String novelty;

    @Column(name = "goals", nullable = false, columnDefinition = "TEXT")
    private String goals;

    @Column(name = "methods", nullable = false, columnDefinition = "TEXT")
    private String methods;

    @Column(name = "results", nullable = false, columnDefinition = "TEXT")
    private String results;

    @Column(name = "sources_review", nullable = false, columnDefinition = "TEXT")
    private String sourcesReview;

    protected Thesis() {
    }

    public Thesis(String novelty, String goals, String methods, String results, String sourcesReview) {
        this.novelty = novelty;
        this.goals = goals;
        this.methods = methods;
        this.results = results;
        this.sourcesReview = sourcesReview;
    }

    public String getNovelty() {
        return novelty;
    }

    public String getGoals() {
        return goals;
    }

    public String getMethods() {
        return methods;
    }

    public String getResults() {
        return results;
    }

    public String getSourcesReview() {
        return sourcesReview;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Thesis t)) return false;
        return Objects.equals(novelty, t.novelty)
                && Objects.equals(goals, t.goals)
                && Objects.equals(methods, t.methods)
                && Objects.equals(results, t.results)
                && Objects.equals(sourcesReview, t.sourcesReview);
    }

    @Override
    public int hashCode() {
        return Objects.hash(novelty, goals, methods, results, sourcesReview);
    }
}
